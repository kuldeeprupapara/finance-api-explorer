package com.example.finance.service;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;

/** Opt-in network diagnostic: run with -Dyahoo.websocket.diagnostic=true. */
@Tag("integration")
@SpringBootTest
@EnabledIfSystemProperty(named = "yahoo.websocket.diagnostic", matches = "true")
class YahooWebSocketDiagnosticTest {
    @Autowired YahooWebSocketClient client;

    @Test
    void receivesAndDecodesAGoogleQuote() {
        var quote = client.stream(java.util.List.of("GOOGL")).next().block(Duration.ofSeconds(20));
        assertThat(quote).isNotNull();
        assertThat(quote.symbol()).isEqualTo("GOOGL");
    }
}
