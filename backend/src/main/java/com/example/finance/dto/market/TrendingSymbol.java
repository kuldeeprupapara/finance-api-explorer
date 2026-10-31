package com.example.finance.dto.market;

public record TrendingSymbol(String symbol, String shortName, Double regularMarketPrice, Double changePercent) {
}
