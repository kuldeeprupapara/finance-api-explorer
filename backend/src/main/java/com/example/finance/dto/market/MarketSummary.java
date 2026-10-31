package com.example.finance.dto.market;

import com.example.finance.dto.ResponseMetadata;

import java.util.List;

public record MarketSummary(String region, List<MarketIndex> indices, ResponseMetadata metadata) {

    public record MarketIndex(
            String symbol,
            String shortName,
            Double regularMarketPrice,
            Double change,
            Double changePercent,
            String marketState
    ) {
    }
}
