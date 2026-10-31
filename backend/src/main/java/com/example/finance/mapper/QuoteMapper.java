package com.example.finance.mapper;

import com.example.finance.dto.ResponseMetadata;
import com.example.finance.dto.market.StockQuote;
import com.example.finance.exception.SymbolNotFoundException;
import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class QuoteMapper {

    public List<StockQuote> map(JsonNode root) {
        JsonNode results = JsonPaths.at(root, "quoteResponse", "result");
        List<StockQuote> quotes = new ArrayList<>();
        if (results != null && results.isArray()) {
            for (JsonNode q : results) {
                quotes.add(mapOne(q));
            }
        }
        if (quotes.isEmpty()) {
            throw new SymbolNotFoundException("requested symbols");
        }
        return quotes;
    }

    private StockQuote mapOne(JsonNode q) {
        return new StockQuote(
                JsonPaths.text(q, "symbol"),
                JsonPaths.text(q, "shortName"),
                JsonPaths.text(q, "longName"),
                JsonPaths.text(q, "currency"),
                JsonPaths.text(q, "fullExchangeName"),
                JsonPaths.text(q, "marketState"),
                JsonPaths.number(q, "regularMarketPrice"),
                JsonPaths.number(q, "regularMarketPreviousClose"),
                JsonPaths.number(q, "regularMarketChange"),
                JsonPaths.number(q, "regularMarketChangePercent"),
                JsonPaths.number(q, "regularMarketDayHigh"),
                JsonPaths.number(q, "regularMarketDayLow"),
                JsonPaths.number(q, "regularMarketOpen"),
                JsonPaths.longVal(q, "regularMarketVolume"),
                JsonPaths.longVal(q, "regularMarketTime"),
                hasDelay(q),
                ResponseMetadata.live(),
                JsonPaths.number(q, "bid"),
                JsonPaths.number(q, "ask")
        );
    }

    private boolean hasDelay(JsonNode q) {
        Long delay = JsonPaths.longVal(q, "exchangeDataDelayedBy");
        return delay != null && delay > 0;
    }
}
