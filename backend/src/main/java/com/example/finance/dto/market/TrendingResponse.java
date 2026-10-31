package com.example.finance.dto.market;

import com.example.finance.dto.ResponseMetadata;

import java.util.List;

public record TrendingResponse(String region, List<TrendingSymbol> symbols, ResponseMetadata metadata) {
}
