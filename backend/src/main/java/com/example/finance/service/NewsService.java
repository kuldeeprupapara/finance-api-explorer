package com.example.finance.service;

import com.example.finance.cache.CacheNames;
import com.example.finance.client.YahooFinanceClient;
import com.example.finance.dto.market.NewsFeed;
import com.example.finance.mapper.NewsMapper;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

import java.util.Map;

@Service
public class NewsService {
    private static final Map<String, String> MARKET_QUERIES = Map.of(
            "US", "US stock market", "GB", "UK stock market", "IN", "India stock market", "CA", "Canada stock market",
            "AU", "Australia stock market", "DE", "Germany stock market", "FR", "France stock market", "JP", "Japan stock market", "HK", "Hong Kong stock market", "SG", "Singapore stock market");
    private final YahooFinanceClient client;
    private final NewsMapper mapper;
    public NewsService(YahooFinanceClient client, NewsMapper mapper) { this.client = client; this.mapper = mapper; }

    @Cacheable(cacheNames = CacheNames.NEWS, key = "'asset:' + #symbol + ':' + #limit")
    public Mono<NewsFeed> asset(String symbol, int limit) { return client.searchNews(symbol, limit).map(json -> mapper.map(json, "ASSET", symbol)); }

    @Cacheable(cacheNames = CacheNames.NEWS, key = "'market:' + #region + ':' + #limit")
    public Mono<NewsFeed> market(String region, int limit) {
        return client.searchNews(MARKET_QUERIES.get(region), limit).map(json -> mapper.map(json, "MARKET", region));
    }
}
