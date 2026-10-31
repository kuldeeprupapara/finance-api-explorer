package com.example.finance.service;

import com.example.finance.cache.CacheNames;
import com.example.finance.client.YahooFinanceClient;
import com.example.finance.dto.market.StockQuote;
import com.example.finance.mapper.QuoteMapper;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

import java.util.List;

@Service
public class QuoteService {

    private final YahooFinanceClient client;
    private final QuoteMapper mapper;

    public QuoteService(YahooFinanceClient client, QuoteMapper mapper) {
        this.client = client;
        this.mapper = mapper;
    }

    @Cacheable(cacheNames = CacheNames.QUOTE, key = "#symbol")
    public Mono<StockQuote> getQuote(String symbol) {
        return getQuotes(List.of(symbol)).map(list -> list.get(0));
    }

    @Cacheable(cacheNames = CacheNames.QUOTE, key = "#symbols")
    public Mono<List<StockQuote>> getQuotes(List<String> symbols) {
        return client.getQuotes(String.join(",", symbols)).map(mapper::map);
    }

    /**
     * Fetches the current quotes without the short-lived REST cache. Streaming
     * consumers use this method so each polling cycle can observe fresh data.
     */
    public Mono<List<StockQuote>> getLiveQuotes(List<String> symbols) {
        return client.getQuotes(String.join(",", symbols)).map(mapper::map);
    }
}
