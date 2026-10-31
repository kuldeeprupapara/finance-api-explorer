package com.example.finance.service;

import com.example.finance.cache.CacheNames;
import com.example.finance.client.YahooFinanceClient;
import com.example.finance.dto.market.ChartResponse;
import com.example.finance.mapper.ChartMapper;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

@Service
public class ChartService {

    private final YahooFinanceClient client;
    private final ChartMapper mapper;

    public ChartService(YahooFinanceClient client, ChartMapper mapper) {
        this.client = client;
        this.mapper = mapper;
    }

    @Cacheable(cacheNames = CacheNames.CHART,
            key = "#symbol + ':' + #range + ':' + #interval + ':' + #period1 + ':' + #period2 + ':' + #includeEvents + ':' + #includeAdjustedClose")
    public Mono<ChartResponse> getChart(String symbol, String range, String interval, Long period1, Long period2,
                                        boolean includeEvents, boolean includeAdjustedClose) {
        return client.getChart(symbol, range, interval, period1, period2, includeEvents, includeAdjustedClose)
                .map(json -> mapper.map(json, symbol, range, interval));
    }
}
