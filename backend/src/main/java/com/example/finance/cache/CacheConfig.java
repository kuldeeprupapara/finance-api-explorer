package com.example.finance.cache;

import com.example.finance.config.CacheProperties;
import com.github.benmanes.caffeine.cache.AsyncCache;
import com.github.benmanes.caffeine.cache.Caffeine;
import org.springframework.cache.CacheManager;
import org.springframework.cache.caffeine.CaffeineCacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.concurrent.TimeUnit;

/**
 * Registers one Caffeine ASYNC cache per data category, each with its own TTL.
 * Async caches are required (not plain sync Caffeine caches) so Spring's reactive
 * cache support (6.1+) can back @Cacheable on Mono-returning service methods without
 * blocking a thread, and so concurrent lookups for the same key are de-duplicated.
 */
@Configuration
public class CacheConfig {

    @Bean
    public CacheManager cacheManager(CacheProperties props) {
        CaffeineCacheManager manager = new CaffeineCacheManager();
        manager.registerCustomCache(CacheNames.SEARCH, buildCache(props.ttlSeconds().search(), props.maxSize()));
        manager.registerCustomCache(CacheNames.QUOTE, buildCache(props.ttlSeconds().quote(), props.maxSize()));
        manager.registerCustomCache(CacheNames.CHART, buildCache(props.ttlSeconds().chart(), props.maxSize()));
        manager.registerCustomCache(CacheNames.FUNDAMENTALS, buildCache(props.ttlSeconds().fundamentals(), props.maxSize()));
        manager.registerCustomCache(CacheNames.MARKET_SUMMARY, buildCache(props.ttlSeconds().marketSummary(), props.maxSize()));
        manager.registerCustomCache(CacheNames.TRENDING, buildCache(props.ttlSeconds().trending(), props.maxSize()));
        manager.registerCustomCache(CacheNames.NEWS, buildCache(props.ttlSeconds().news(), props.maxSize()));
        return manager;
    }

    private AsyncCache<Object, Object> buildCache(long ttlSeconds, int maxSize) {
        return Caffeine.newBuilder()
                .expireAfterWrite(ttlSeconds, TimeUnit.SECONDS)
                .maximumSize(maxSize)
                .buildAsync();
    }
}
