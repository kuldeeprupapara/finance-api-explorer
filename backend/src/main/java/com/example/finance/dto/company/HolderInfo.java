package com.example.finance.dto.company;

import com.example.finance.dto.ResponseMetadata;

import java.util.List;

public record HolderInfo(
        String symbol,
        Double insidersPercentHeld,
        Double institutionsPercentHeld,
        List<MajorHolder> topInstitutionalHolders,
        List<MajorHolder> topMutualFundHolders,
        ResponseMetadata metadata
) {

    public record MajorHolder(String organization, Long sharesHeld, Double percentHeld, Long reportDateEpoch) {
    }
}
