package com.example.finance.dto.screener;

import com.example.finance.dto.ResponseMetadata;

import java.util.List;

public record ScreenerResult(long total, List<ScreenerResultItem> items, ResponseMetadata metadata) {

    public record ScreenerResultItem(
            String symbol,
            String shortName,
            Double regularMarketPrice,
            Double changePercent,
            Long marketCap,
            String exchange
    ) {
    }
}
