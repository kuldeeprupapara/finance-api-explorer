package com.example.finance.service;

import com.example.finance.FinanceApplication;
import com.example.finance.client.YahooFinanceClient;
import com.example.finance.dto.market.ChartResponse;
import com.example.finance.exception.UpstreamUnavailableException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.time.Duration;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/**
 * Verifies the untested-but-load-bearing assumption that @Cacheable works on
 * Mono-returning methods when backed by a Caffeine AsyncCache (Spring 6.1+
 * reactive cache support). If this regresses, every cache TTL in application.yml
 * becomes a no-op and every request hits Yahoo directly.
 */
@SpringBootTest(classes = FinanceApplication.class)
class CacheBehaviorTest {

    @MockBean
    private YahooFinanceClient yahooFinanceClient;

    @Autowired
    private ChartService chartService;

    private static final String CHART_JSON = """
            {"chart":{"result":[{"meta":{"currency":"USD","exchangeName":"NMS"},"timestamp":[1700000000],
            "indicators":{"quote":[{"open":[1.0],"high":[2.0],"low":[0.5],"close":[1.5],"volume":[100]}]}}]}}
            """;

    @BeforeEach
    void resetMock() {
        // The cache bean and mock bean are shared across test methods in this class (same Spring
        // context), so each test uses symbols no other test touches, and starts with a clean mock.
        reset(yahooFinanceClient);
    }

    @Test
    void secondCallWithSameParamsUsesCacheInsteadOfCallingClientAgain() {
        AtomicInteger invocationCount = new AtomicInteger();
        when(yahooFinanceClient.getChart(anyString(), anyString(), anyString(), any(), any(), anyBoolean(), anyBoolean()))
                .thenAnswer(inv -> {
                    invocationCount.incrementAndGet();
                    return Mono.just(new ObjectMapper().readTree(CHART_JSON));
                });

        ChartResponse first = chartService.getChart("AAPL", "1mo", "1d", null, null, false, true).block(Duration.ofSeconds(5));
        ChartResponse second = chartService.getChart("AAPL", "1mo", "1d", null, null, false, true).block(Duration.ofSeconds(5));

        assertThat(first).isNotNull();
        assertThat(second).isNotNull();
        assertThat(second.symbol()).isEqualTo(first.symbol());
        assertThat(invocationCount.get())
                .as("YahooFinanceClient.getChart should be invoked once; the second call must be served from cache")
                .isEqualTo(1);
        verify(yahooFinanceClient, times(1))
                .getChart(anyString(), anyString(), anyString(), any(), any(), anyBoolean(), anyBoolean());
    }

    @Test
    void differentParamsBypassCacheAndCallClientAgain() {
        when(yahooFinanceClient.getChart(anyString(), anyString(), anyString(), any(), any(), anyBoolean(), anyBoolean()))
                .thenAnswer(inv -> Mono.just(new ObjectMapper().readTree(CHART_JSON)));

        chartService.getChart("GOOGL", "1mo", "1d", null, null, false, true).block(Duration.ofSeconds(5));
        chartService.getChart("MSFT", "1mo", "1d", null, null, false, true).block(Duration.ofSeconds(5));

        verify(yahooFinanceClient, times(2))
                .getChart(anyString(), anyString(), anyString(), any(), any(), anyBoolean(), anyBoolean());
    }

    @Test
    void errorsAreNeverCached() {
        when(yahooFinanceClient.getChart(anyString(), anyString(), anyString(), any(), any(), anyBoolean(), anyBoolean()))
                .thenReturn(Mono.error(new UpstreamUnavailableException("boom")));

        StepVerifier.create(chartService.getChart("ZZZFAIL", "1mo", "1d", null, null, false, true))
                .expectError(UpstreamUnavailableException.class)
                .verify();
        StepVerifier.create(chartService.getChart("ZZZFAIL", "1mo", "1d", null, null, false, true))
                .expectError(UpstreamUnavailableException.class)
                .verify();

        verify(yahooFinanceClient, times(2))
                .getChart(anyString(), anyString(), anyString(), any(), any(), anyBoolean(), anyBoolean());
    }
}
