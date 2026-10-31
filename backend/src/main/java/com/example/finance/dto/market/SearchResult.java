package com.example.finance.dto.market;

import com.example.finance.dto.ResponseMetadata;

import java.util.List;

public record SearchResult(String query, List<SearchResultItem> items, ResponseMetadata metadata) {

    public record SearchResultItem(
            String symbol,
            String shortName,
            String longName,
            String exchange,
            String quoteType,
            String typeDisplay
    ) {
    }
}
