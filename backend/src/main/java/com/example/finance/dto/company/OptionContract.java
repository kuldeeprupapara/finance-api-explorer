package com.example.finance.dto.company;

public record OptionContract(
        String contractSymbol,
        Double strike,
        Double lastPrice,
        Double bid,
        Double ask,
        Long volume,
        Long openInterest,
        Double impliedVolatility,
        boolean inTheMoney,
        Long expirationEpoch
) {
}
