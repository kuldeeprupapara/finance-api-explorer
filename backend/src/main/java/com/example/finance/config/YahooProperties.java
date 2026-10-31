package com.example.finance.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "yahoo")
public record YahooProperties(
        String baseUrl,
        String baseUrlFallback,
        String consentUrl,
        String crumbUrl,
        long connectTimeoutMs,
        long responseTimeoutMs,
        int maxRetries,
        String userAgent
) {
}
