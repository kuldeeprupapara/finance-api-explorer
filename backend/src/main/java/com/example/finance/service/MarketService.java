package com.example.finance.service;

import com.example.finance.cache.CacheNames;
import com.example.finance.client.YahooFinanceClient;
import com.example.finance.dto.market.MarketSummary;
import com.example.finance.dto.market.MarketTime;
import com.example.finance.dto.market.TrendingResponse;
import com.example.finance.mapper.MarketMapper;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class MarketService {

    private final YahooFinanceClient client;
    private final MarketMapper mapper;
    private final QuoteService quoteService;

    public MarketService(YahooFinanceClient client, MarketMapper mapper, QuoteService quoteService) {
        this.client = client;
        this.mapper = mapper;
        this.quoteService = quoteService;
    }

    @Cacheable(cacheNames = CacheNames.MARKET_SUMMARY, key = "#region")
    public Mono<MarketSummary> getSummary(String region) {
        return client.getMarketSummary(region).map(json -> mapper.mapSummary(json, region));
    }

    public Mono<MarketTime> getTime() {
        return client.getMarketTime().map(mapper::mapTime);
    }

    @Cacheable(cacheNames = CacheNames.TRENDING, key = "#region")
    public Mono<TrendingResponse> getTrending(String region) {
        return client.getTrending(region)
                .map(json -> mapper.mapTrending(json, region))
                .flatMap(this::enrichTrendingQuotes);
    }

    private Mono<TrendingResponse> enrichTrendingQuotes(TrendingResponse discovered) {
        List<String> symbols = discovered.symbols().stream().map(s -> s.symbol()).toList();
        if (symbols.isEmpty()) return Mono.just(discovered);
        // Yahoo's trending endpoint is symbol-only. Fetch all display fields in one
        // quote request instead of making one request per ticker.
        return quoteService.getQuotes(symbols)
                .map(quotes -> {
                    Map<String, com.example.finance.dto.market.StockQuote> bySymbol = quotes.stream()
                            .collect(Collectors.toMap(q -> q.symbol(), Function.identity(), (first, ignored) -> first));
                    return new TrendingResponse(discovered.region(), discovered.symbols().stream()
                            .map(item -> mapper.mergeTrendingQuote(item, bySymbol.get(item.symbol())))
                            .toList(), discovered.metadata());
                })
                .onErrorReturn(discovered);
    }
}
