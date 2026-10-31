package com.example.finance.dto.company;

import com.example.finance.dto.ResponseMetadata;

public record CompanySummary(
        String symbol,
        String shortName,
        String longName,
        String currency,
        String exchange,
        Double regularMarketPrice,
        Double previousClose,
        Double marketCap,
        Double trailingPE,
        Double forwardPE,
        Double dividendYield,
        Double fiftyTwoWeekHigh,
        Double fiftyTwoWeekLow,
        Long averageVolume,
        ResponseMetadata metadata
) {
}
