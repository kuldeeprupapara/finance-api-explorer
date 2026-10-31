package com.example.finance.health;

import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Central registry of every logical Yahoo Finance integration this backend exposes.
 * Populated at startup; updated by the Yahoo client after every upstream call.
 */
@Component
public class EndpointRegistry {

    private final Map<String, EndpointHealth> endpoints = new ConcurrentHashMap<>();

    public EndpointRegistry() {
        register("chart", "/api/market/chart/{symbol}", "/v8/finance/chart/{symbol}", false);
        register("search", "/api/market/search", "/v1/finance/search", false);
        register("news", "/api/news", "/v1/finance/search", false);
        register("quote", "/api/market/quote/{symbol}", "/v7/finance/quote", true);
        register("quotes", "/api/market/quotes", "/v7/finance/quote", true);
        register("quoteSummary", "/api/company/{symbol}/*", "/v10/finance/quoteSummary/{symbol}", true);
        register("financials", "/api/company/{symbol}/financials", "/ws/fundamentals-timeseries/v1/finance/timeseries/{symbol}", true);
        register("options", "/api/company/{symbol}/options", "/v7/finance/options/{symbol}", false);
        register("marketSummary", "/api/market/summary", "/v6/finance/quote/marketSummary", false);
        register("marketTime", "/api/market/time", "/v6/finance/markettime", false);
        register("trending", "/api/market/trending", "/v1/finance/trending/{region}", false);
        register("screener", "/api/market/screener", "/v1/finance/screener", true);
        register("streaming", "/api/market/streaming/quotes", "wss://streamer.finance.yahoo.com/?version=2 (SSE bridge)", false);
    }

    private void register(String name, String appRoute, String upstreamRoute, boolean requiresAuth) {
        endpoints.put(name, new EndpointHealth(name, appRoute, upstreamRoute, requiresAuth, EndpointStatus.EXPERIMENTAL));
    }

    public EndpointHealth get(String name) {
        EndpointHealth health = endpoints.get(name);
        if (health == null) {
            throw new IllegalArgumentException("Unknown endpoint registry key: " + name);
        }
        return health;
    }

    public List<EndpointHealth> listAll() {
        return List.copyOf(endpoints.values());
    }
}
