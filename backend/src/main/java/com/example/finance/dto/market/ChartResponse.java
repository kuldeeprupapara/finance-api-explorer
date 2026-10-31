package com.example.finance.dto.market;

import com.example.finance.dto.ResponseMetadata;

import java.util.List;

public record ChartResponse(
        String symbol,
        String currency,
        String exchangeName,
        String timezone,
        long gmtOffsetSeconds,
        String interval,
        String range,
        List<HistoricalCandle> candles,
        List<CorporateAction> dividends,
        List<CorporateAction> splits,
        ResponseMetadata metadata
) {
}
