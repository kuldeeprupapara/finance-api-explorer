package com.example.finance.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "cache")
public record CacheProperties(TtlSeconds ttlSeconds, int maxSize) {

    public record TtlSeconds(
            long search,
            long quote,
            long chart,
            long fundamentals,
            long marketSummary,
            long trending,
            long news
    ) {
    }
}
