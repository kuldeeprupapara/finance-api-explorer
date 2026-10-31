package com.example.finance.service;

import com.example.finance.cache.CacheNames;
import com.example.finance.client.YahooFinanceClient;
import com.example.finance.dto.market.SearchResult;
import com.example.finance.mapper.SearchMapper;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

@Service
public class SearchService {

    private final YahooFinanceClient client;
    private final SearchMapper mapper;

    public SearchService(YahooFinanceClient client, SearchMapper mapper) {
        this.client = client;
        this.mapper = mapper;
    }

    @Cacheable(cacheNames = CacheNames.SEARCH, key = "#query + ':' + #count")
    public Mono<SearchResult> search(String query, int count) {
        return client.search(query, count).map(json -> mapper.map(json, query));
    }
}
