package com.example.finance.dto.market;

import com.example.finance.dto.ResponseMetadata;

public record MarketTime(
        String exchange,
        String marketState,
        Long serverTimeEpoch,
        String timezone,
        ResponseMetadata metadata
) {
}
