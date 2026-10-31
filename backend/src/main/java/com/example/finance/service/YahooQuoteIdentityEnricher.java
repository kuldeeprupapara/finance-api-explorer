package com.example.finance.service;

import com.example.finance.dto.market.StockQuote;
import com.example.finance.dto.market.SearchResult;
import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Mono;

import java.time.Duration;
import java.util.concurrent.ConcurrentHashMap;

/**
 * The Yahoo WebSocket pricing payload does not consistently include short_name.
 * Enrich it once from Yahoo's quote endpoint, while retaining all live fields
 * from the WebSocket event.
 */
@Component
public class YahooQuoteIdentityEnricher {
    private final SearchService searchService;
    private final Cache<String, Identity> identities = Caffeine.newBuilder()
            .maximumSize(5_000)
            .expireAfterWrite(Duration.ofHours(24))
            .build();
    private final ConcurrentHashMap<String, Mono<Identity>> inFlight = new ConcurrentHashMap<>();

    public YahooQuoteIdentityEnricher(SearchService searchService) {
        this.searchService = searchService;
    }

    public Mono<StockQuote> enrich(StockQuote live) {
        if (live.symbol() == null || hasText(live.shortName())) {
            return Mono.just(live);
        }
        Identity cached = identities.getIfPresent(live.symbol());
        if (cached != null) {
            return Mono.just(merge(live, cached));
        }
        Mono<Identity> lookup = inFlight.computeIfAbsent(live.symbol(), symbol -> searchService.search(symbol, 8)
                .map(results -> identityFor(symbol, results))
                .doOnNext(identity -> identities.put(symbol, identity))
                .doFinally(signal -> inFlight.remove(symbol))
                .cache());
        return lookup.map(identity -> merge(live, identity)).onErrorReturn(live);
    }

    private static Identity identityFor(String symbol, SearchResult results) {
        return results.items().stream()
                .filter(item -> symbol.equalsIgnoreCase(item.symbol()))
                .findFirst()
                .map(item -> new Identity(item.shortName(), item.longName(), item.exchange()))
                .orElseGet(() -> results.items().stream().findFirst()
                        .map(item -> new Identity(item.shortName(), item.longName(), item.exchange()))
                        .orElse(new Identity(null, null, null)));
    }

    private static StockQuote merge(StockQuote live, Identity identity) {
        return new StockQuote(
                live.symbol(), first(live.shortName(), identity.shortName(), identity.longName()),
                first(live.longName(), identity.longName()), live.currency(),
                first(live.exchange(), identity.exchange()), live.marketState(), live.regularMarketPrice(),
                live.previousClose(), live.change(), live.changePercent(), live.dayHigh(), live.dayLow(), live.open(),
                live.volume(), live.regularMarketTime(), live.delayed(), live.metadata(), live.bid(), live.ask());
    }

    private static boolean hasText(String value) { return value != null && !value.isBlank(); }
    private static String first(String... values) {
        for (String value : values) if (hasText(value)) return value;
        return null;
    }

    private record Identity(String shortName, String longName, String exchange) { }
}
