package com.example.finance.dto.company;

import com.example.finance.dto.ResponseMetadata;

import java.util.List;

public record OptionsChain(
        String symbol,
        Double underlyingPrice,
        List<Long> expirationDates,
        Long selectedExpiration,
        List<OptionContract> calls,
        List<OptionContract> puts,
        ResponseMetadata metadata
) {
}
