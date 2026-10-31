package com.example.finance.client;

import com.example.finance.client.auth.YahooAuthService;
import com.example.finance.client.auth.YahooSession;
import com.example.finance.config.YahooProperties;
import com.example.finance.exception.*;
import com.example.finance.health.EndpointRegistry;
import com.example.finance.health.EndpointStatus;
import com.fasterxml.jackson.databind.JsonNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientRequestException;
import org.springframework.web.util.UriBuilder;
import reactor.core.publisher.Mono;
import reactor.util.retry.Retry;

import java.net.URI;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Map;
import java.util.function.Function;

/**
 * Single integration point with Yahoo Finance's unofficial endpoints.
 * Controllers and services never talk to Yahoo directly; everything funnels
 * through here so error mapping, retries and endpoint health tracking stay centralized.
 */
@Component
public class YahooFinanceClient {

    private static final Logger log = LoggerFactory.getLogger(YahooFinanceClient.class);

    private final WebClient webClient;
    private final YahooAuthService authService;
    private final EndpointRegistry registry;
    private final YahooProperties props;

    public YahooFinanceClient(WebClient yahooWebClient, YahooAuthService authService,
                               EndpointRegistry registry, YahooProperties props) {
        this.webClient = yahooWebClient;
        this.authService = authService;
        this.registry = registry;
        this.props = props;
    }

    public Mono<JsonNode> getChart(String symbol, String range, String interval, Long period1, Long period2,
                                    boolean includeEvents, boolean includeAdjustedClose) {
        return execute("chart", uriBuilder -> {
            uriBuilder.path("/v8/finance/chart/{symbol}")
                    .queryParam("interval", interval)
                    .queryParam("includeAdjustedClose", includeAdjustedClose);
            if (period1 != null && period2 != null) {
                uriBuilder.queryParam("period1", period1).queryParam("period2", period2);
            } else {
                uriBuilder.queryParam("range", range);
            }
            if (includeEvents) {
                uriBuilder.queryParam("events", "div,splits");
            }
            return uriBuilder.build(symbol);
        }, null);
    }

    public Mono<JsonNode> search(String query, int count) {
        return execute("search", uriBuilder -> uriBuilder.path("/v1/finance/search")
                .queryParam("q", query)
                .queryParam("quotesCount", count)
                .queryParam("newsCount", 0)
                .build(), null);
    }

    /** Headlines are metadata only; article pages are never fetched or proxied. */
    public Mono<JsonNode> searchNews(String query, int count) {
        return execute("news", uriBuilder -> uriBuilder.path("/v1/finance/search")
                .queryParam("q", query)
                .queryParam("quotesCount", 0)
                .queryParam("newsCount", count)
                .build(), null);
    }

    public Mono<JsonNode> getQuotes(String symbolsCsv) {
        return withSession("quote", session -> execute("quote", uriBuilder -> uriBuilder
                .path("/v7/finance/quote")
                .queryParam("symbols", symbolsCsv)
                .queryParam("crumb", session.crumb())
                .build(), session));
    }

    public Mono<JsonNode> getQuoteSummary(String symbol, String modulesCsv) {
        return withSession("quoteSummary", session -> execute("quoteSummary", uriBuilder -> uriBuilder
                .path("/v10/finance/quoteSummary/{symbol}")
                .queryParam("modules", modulesCsv)
                .queryParam("crumb", session.crumb())
                .build(symbol), session));
    }

    /** Yahoo serves income-statement history through this endpoint, not quoteSummary. */
    public Mono<JsonNode> getFundamentalsTimeseries(String symbol, String period) {
        String prefix = "quarterly".equalsIgnoreCase(period) ? "quarterly" : "annual";
        String types = String.join(",",
                prefix + "TotalRevenue", prefix + "NetIncome", prefix + "OperatingIncome",
                prefix + "EBITDA", prefix + "FreeCashFlow");
        long period2 = LocalDate.now(ZoneOffset.UTC).plusDays(1).atStartOfDay().toEpochSecond(ZoneOffset.UTC);
        long period1 = LocalDate.now(ZoneOffset.UTC).minusYears(6).atStartOfDay().toEpochSecond(ZoneOffset.UTC);
        return withSession("financials", session -> execute("financials", uriBuilder -> uriBuilder
                .path("/ws/fundamentals-timeseries/v1/finance/timeseries/{symbol}")
                .queryParam("symbol", symbol)
                .queryParam("type", types)
                .queryParam("period1", period1)
                .queryParam("period2", period2)
                .queryParam("crumb", session.crumb())
                .build(symbol), session));
    }

    public Mono<JsonNode> getOptions(String symbol, Long date) {
        return withSession("options", session -> execute("options", uriBuilder -> {
            uriBuilder.path("/v7/finance/options/{symbol}")
                    .queryParam("crumb", session.crumb());
            if (date != null) {
                uriBuilder.queryParam("date", date);
            }
            return uriBuilder.build(symbol);
        }, session));
    }

    public Mono<JsonNode> getMarketSummary(String region) {
        return execute("marketSummary", uriBuilder -> uriBuilder.path("/v6/finance/quote/marketSummary")
                .queryParam("region", region)
                .build(), null);
    }

    public Mono<JsonNode> getMarketTime() {
        return execute("marketTime", uriBuilder -> uriBuilder.path("/v6/finance/markettime")
                .queryParam("formatted", "true")
                .queryParam("key", "finance")
                .queryParam("lang", "en-US")
                .queryParam("market", "us_market")
                .build(), null);
    }

    public Mono<JsonNode> getTrending(String region) {
        return execute("trending", uriBuilder -> uriBuilder.path("/v1/finance/trending/{region}").build(region), null);
    }

    public Mono<JsonNode> screener(Map<String, Object> payload) {
        return withSession("screener", session -> webClient.post()
                .uri(uriBuilder -> uriBuilder.path("/v1/finance/screener")
                        .queryParam("crumb", session.crumb())
                        .build())
                .header(HttpHeaders.COOKIE, session.cookieHeader())
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(payload)
                .exchangeToMono(response -> handleResponse("screener", response))
                .transform(mono -> withRetryAndTracking("screener", mono)));
    }

    // ---- shared machinery -------------------------------------------------

    private Mono<JsonNode> withSession(String endpointName, Function<YahooSession, Mono<JsonNode>> call) {
        return authService.session()
                .flatMap(call)
                .onErrorResume(UpstreamUnauthorizedException.class, ex -> {
                    authService.invalidate();
                    return Mono.error(ex);
                });
    }

    private Mono<JsonNode> execute(String endpointName, Function<UriBuilder, URI> uriFunction, YahooSession session) {
        WebClient.RequestHeadersSpec<?> request = webClient.get()
                .uri(uriFunction);
        if (session != null) {
            request = request.header(HttpHeaders.COOKIE, session.cookieHeader());
        }
        Mono<JsonNode> call = request.exchangeToMono(response -> handleResponse(endpointName, response));
        return withRetryAndTracking(endpointName, call);
    }

    private Mono<JsonNode> withRetryAndTracking(String endpointName, Mono<JsonNode> call) {
        Instant start = Instant.now();
        return call
                .retryWhen(Retry.backoff(props.maxRetries(), Duration.ofMillis(300))
                        .jitter(0.5)
                        .filter(YahooFinanceClient::isTransient)
                        .onRetryExhaustedThrow((spec, signal) -> signal.failure()))
                .onErrorMap(WebClientRequestException.class, ex -> isTimeout(ex)
                        ? new UpstreamTimeoutException(
                                "Timed out reaching Yahoo endpoint '" + endpointName + "': " + rootMessage(ex))
                        : new UpstreamUnavailableException(
                                "Network error reaching Yahoo endpoint '" + endpointName + "': " + rootMessage(ex)))
                .doOnSuccess(node -> registry.get(endpointName)
                        .recordSuccess(HttpStatus.OK.value(), durationMs(start)))
                .doOnError(ApiException.class, ex -> registry.get(endpointName)
                        .recordFailure(statusFor(ex), ex.getStatus().value(), durationMs(start), ex.getMessage()));
    }

    private static String rootMessage(Throwable ex) {
        Throwable cause = ex;
        while (cause.getCause() != null) {
            cause = cause.getCause();
        }
        return cause.getMessage();
    }

    private static boolean isTimeout(Throwable ex) {
        Throwable cause = ex;
        while (cause != null) {
            if (cause instanceof java.util.concurrent.TimeoutException
                    || cause instanceof io.netty.handler.timeout.ReadTimeoutException
                    || cause instanceof io.netty.handler.timeout.WriteTimeoutException
                    || cause instanceof io.netty.channel.ConnectTimeoutException) {
                return true;
            }
            cause = cause.getCause();
        }
        return false;
    }

    private Mono<JsonNode> handleResponse(String endpointName, org.springframework.web.reactive.function.client.ClientResponse response) {
        if (response.statusCode().is2xxSuccessful()) {
            return response.bodyToMono(JsonNode.class)
                    .switchIfEmpty(Mono.error(new InvalidUpstreamResponseException(
                            "Empty response body from Yahoo endpoint '" + endpointName + "'")));
        }
        return response.bodyToMono(String.class).defaultIfEmpty("")
                .flatMap(body -> Mono.error(mapError(endpointName, response.statusCode().value(),
                        response.headers().asHttpHeaders(), body)));
    }

    private ApiException mapError(String endpointName, int rawStatus, HttpHeaders headers, String body) {
        return switch (rawStatus) {
            case 401 -> new UpstreamUnauthorizedException(
                    "Yahoo rejected the request to '" + endpointName + "' as unauthorized");
            case 403 -> new UpstreamForbiddenException(
                    "Yahoo rejected the request to '" + endpointName + "' as forbidden");
            case 404 -> new SymbolNotFoundException(endpointName);
            case 429 -> new UpstreamRateLimitedException(
                    "Yahoo rate-limited the request to '" + endpointName + "'", parseRetryAfter(headers));
            default -> rawStatus >= 500
                    ? new UpstreamUnavailableException("Yahoo endpoint '" + endpointName + "' returned " + rawStatus)
                    : new InvalidUpstreamResponseException(
                    "Yahoo endpoint '" + endpointName + "' returned unexpected status " + rawStatus + ": " + truncate(body));
        };
    }

    private static boolean isTransient(Throwable throwable) {
        if (throwable instanceof UpstreamUnavailableException || throwable instanceof UpstreamTimeoutException) {
            return true;
        }
        return throwable instanceof WebClientRequestException;
    }

    private static EndpointStatus statusFor(ApiException ex) {
        if (ex instanceof UpstreamUnauthorizedException || ex instanceof UpstreamForbiddenException) {
            return EndpointStatus.AVAILABLE_WITH_LIMITATIONS;
        }
        if (ex instanceof UnsupportedEndpointException) {
            return EndpointStatus.UNAVAILABLE;
        }
        return EndpointStatus.EXPERIMENTAL;
    }

    private static Long parseRetryAfter(HttpHeaders headers) {
        String value = headers.getFirst(HttpHeaders.RETRY_AFTER);
        try {
            return value == null ? null : Long.parseLong(value);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private static long durationMs(Instant start) {
        return Duration.between(start, Instant.now()).toMillis();
    }

    private static String truncate(String body) {
        if (body == null) return "";
        return body.length() > 300 ? body.substring(0, 300) + "..." : body;
    }
}
