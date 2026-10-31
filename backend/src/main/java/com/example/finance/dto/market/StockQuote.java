package com.example.finance.dto.market;

import com.example.finance.dto.ResponseMetadata;

public record StockQuote(
        String symbol,
        String shortName,
        String longName,
        String currency,
        String exchange,
        String marketState,
        Double regularMarketPrice,
        Double previousClose,
        Double change,
        Double changePercent,
        Double dayHigh,
        Double dayLow,
        Double open,
        Long volume,
        Long regularMarketTime,
        boolean delayed,
        ResponseMetadata metadata,
        Double bid,
        Double ask
) {
}
