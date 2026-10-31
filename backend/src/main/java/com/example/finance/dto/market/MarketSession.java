package com.example.finance.dto.market;

/** A display-ready market session. Times are epoch seconds in UTC. */
public record MarketSession(
        String exchangeId,
        String exchangeName,
        String region,
        String timezone,
        String state,
        Long localTimeEpoch,
        Long nextOpenEpoch,
        Long nextCloseEpoch,
        boolean continuous
) { }
