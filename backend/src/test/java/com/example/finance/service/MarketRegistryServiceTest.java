package com.example.finance.service;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class MarketRegistryServiceTest {
    private final MarketRegistryService registry = new MarketRegistryService();

    @Test
    void coverageIncludesGlobalEquitiesAndCrypto() {
        var coverage = registry.coverage();

        assertThat(coverage.assetClasses()).contains("EQUITY", "CRYPTO");
        assertThat(coverage.exchanges()).extracting(exchange -> exchange.id()).contains("NYSE", "NSE", "TSE", "CRYPTO");
    }

    @Test
    void cryptoSessionIsAlwaysContinuousAndOpen() {
        var session = registry.sessions(List.of("CRYPTO")).get(0);

        assertThat(session.continuous()).isTrue();
        assertThat(session.state()).isEqualTo("OPEN");
        assertThat(session.nextOpenEpoch()).isNull();
        assertThat(session.nextCloseEpoch()).isNull();
    }
}
