package com.example.finance.client;

import com.example.finance.client.auth.YahooAuthService;
import com.example.finance.config.WebClientConfig;
import com.example.finance.config.YahooProperties;
import com.example.finance.exception.*;
import com.example.finance.health.EndpointRegistry;
import okhttp3.mockwebserver.MockResponse;
import okhttp3.mockwebserver.MockWebServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.test.StepVerifier;

import java.time.Duration;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Exercises the real error-mapping/retry logic against a MockWebServer standing in for
 * Yahoo, per the spec's "use mocked upstream HTTP responses for repeatable tests" and
 * "do not require real Yahoo access to pass unit tests" requirements.
 */
class YahooFinanceClientTest {

    private MockWebServer server;

    @BeforeEach
    void startServer() throws Exception {
        server = new MockWebServer();
        server.start();
    }

    @AfterEach
    void stopServer() throws Exception {
        server.shutdown();
    }

    private YahooFinanceClient newClient(int maxRetries, long responseTimeoutMs) {
        String baseUrl = server.url("/").toString();
        YahooProperties props = new YahooProperties(
                baseUrl, baseUrl, baseUrl + "consent", baseUrl + "crumb",
                2000, responseTimeoutMs, maxRetries, "test-agent");

        // Reuse the production bean factory so the test exercises the real ReadTimeoutHandler wiring.
        WebClientConfig config = new WebClientConfig();
        var httpClient = config.yahooHttpClient(props);
        WebClient dataClient = config.yahooWebClient(props, httpClient);
        YahooAuthService authService = new YahooAuthService(WebClient.builder(), props, httpClient);
        EndpointRegistry registry = new EndpointRegistry();
        return new YahooFinanceClient(dataClient, authService, registry, props);
    }

    @Test
    void chartSuccess_returnsParsedJson() {
        server.enqueue(new MockResponse().setResponseCode(200)
                .addHeader("Content-Type", "application/json")
                .setBody("""
                {"chart":{"result":[{"meta":{"currency":"USD"},"timestamp":[],"indicators":{"quote":[{}]}}]}}
                """));

        YahooFinanceClient client = newClient(2, 5000);

        StepVerifier.create(client.getChart("AAPL", "1mo", "1d", null, null, false, true))
                .assertNext(node -> assertThat(node.path("chart").path("result")).isNotNull())
                .verifyComplete();
    }

    @Test
    void notFound_mapsToSymbolNotFoundException() {
        server.enqueue(new MockResponse().setResponseCode(404).setBody("not found"));
        YahooFinanceClient client = newClient(0, 5000);

        StepVerifier.create(client.getChart("BOGUS", "1mo", "1d", null, null, false, true))
                .expectError(SymbolNotFoundException.class)
                .verify();
    }

    @Test
    void forbidden_mapsToUpstreamForbiddenException() {
        server.enqueue(new MockResponse().setResponseCode(403).setBody("forbidden"));
        YahooFinanceClient client = newClient(0, 5000);

        StepVerifier.create(client.getChart("AAPL", "1mo", "1d", null, null, false, true))
                .expectError(UpstreamForbiddenException.class)
                .verify();
    }

    @Test
    void rateLimited_mapsToUpstreamRateLimitedException_withRetryAfterInDetails() {
        server.enqueue(new MockResponse().setResponseCode(429)
                .addHeader("Retry-After", "30")
                .setBody("slow down"));
        YahooFinanceClient client = newClient(0, 5000);

        StepVerifier.create(client.getChart("AAPL", "1mo", "1d", null, null, false, true))
                .expectErrorSatisfies(ex -> {
                    assertThat(ex).isInstanceOf(UpstreamRateLimitedException.class);
                    ApiException apiEx = (ApiException) ex;
                    assertThat(apiEx.getDetails()).containsEntry("retryAfterSeconds", 30L);
                })
                .verify();
    }

    @Test
    void serverError_retriedThenMapsToUpstreamUnavailableException() {
        // maxRetries=1 => initial attempt + 1 retry = 2 requests total
        server.enqueue(new MockResponse().setResponseCode(500).setBody("boom"));
        server.enqueue(new MockResponse().setResponseCode(500).setBody("boom again"));
        YahooFinanceClient client = newClient(1, 5000);

        StepVerifier.create(client.getChart("AAPL", "1mo", "1d", null, null, false, true))
                .expectError(UpstreamUnavailableException.class)
                .verify();
        assertThat(server.getRequestCount()).isEqualTo(2);
    }

    @Test
    void slowResponse_mapsToUpstreamTimeoutException() {
        server.enqueue(new MockResponse()
                .setHeadersDelay(1, TimeUnit.SECONDS)
                .setResponseCode(200)
                .addHeader("Content-Type", "application/json")
                .setBody("{}"));
        YahooFinanceClient client = newClient(0, 100);

        StepVerifier.create(client.getChart("AAPL", "1mo", "1d", null, null, false, true))
                .expectError(UpstreamTimeoutException.class)
                .verify(Duration.ofSeconds(5));
    }

    @Test
    void emptyBody_mapsToInvalidUpstreamResponseException() {
        server.enqueue(new MockResponse().setResponseCode(200));
        YahooFinanceClient client = newClient(0, 5000);

        StepVerifier.create(client.getChart("AAPL", "1mo", "1d", null, null, false, true))
                .expectError(InvalidUpstreamResponseException.class)
                .verify();
    }

    @Test
    void optionsUsesSessionCookieAndCrumb() throws Exception {
        server.enqueue(new MockResponse().setResponseCode(200).addHeader("Set-Cookie", "A1=test; Path=/"));
        server.enqueue(new MockResponse().setResponseCode(200).setBody("session-crumb"));
        server.enqueue(new MockResponse().setResponseCode(200).addHeader("Content-Type", "application/json")
                .setBody("{\"optionChain\":{\"result\":[]}}"));
        YahooFinanceClient client = newClient(0, 5000);

        StepVerifier.create(client.getOptions("AAPL", null)).expectNextCount(1).verifyComplete();

        server.takeRequest(); // consent
        server.takeRequest(); // crumb
        var optionsRequest = server.takeRequest();
        assertThat(optionsRequest.getPath()).contains("/v7/finance/options/AAPL").contains("crumb=session-crumb");
        assertThat(optionsRequest.getHeader("Cookie")).contains("A1=test");
    }
}
