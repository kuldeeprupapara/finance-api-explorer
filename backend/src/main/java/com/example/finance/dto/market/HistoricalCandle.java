package com.example.finance.dto.market;

public record HistoricalCandle(
        long timestamp,
        Double open,
        Double high,
        Double low,
        Double close,
        Double adjustedClose,
        Long volume
) {
}
