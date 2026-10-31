package com.example.finance.dto.market;

public record CorporateAction(
        long timestamp,
        String type,
        Double dividendAmount,
        Integer splitNumerator,
        Integer splitDenominator
) {
}
