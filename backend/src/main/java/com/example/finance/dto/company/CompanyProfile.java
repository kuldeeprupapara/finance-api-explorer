package com.example.finance.dto.company;

import com.example.finance.dto.ResponseMetadata;

public record CompanyProfile(
        String symbol,
        String longName,
        String sector,
        String industry,
        String website,
        String address,
        String city,
        String country,
        Integer fullTimeEmployees,
        String longBusinessSummary,
        ResponseMetadata metadata
) {
}
