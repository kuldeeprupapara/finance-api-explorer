package com.example.finance.dto.company;

import com.example.finance.dto.ResponseMetadata;

public record SustainabilityScore(
        String symbol,
        Double totalEsg,
        Double environmentScore,
        Double socialScore,
        Double governanceScore,
        String peerGroup,
        Long ratingMonthEpoch,
        ResponseMetadata metadata
) {
}
