package com.example.finance.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

@ConfigurationProperties(prefix = "yahoo.websocket")
public record YahooWebSocketProperties(
        String url,
        boolean enabled,
        long initialReconnectDelayMs,
        long maxReconnectDelayMs,
        int reconnectLimit,
        List<String> initialSubscriptions,
        int maxSubscriptions,
        long staleAfterSeconds
) {
}
