package com.example.finance.dto.market;

import java.util.List;

/** Public catalogue of the markets the application can describe. */
public record MarketCoverage(List<Exchange> exchanges, List<String> assetClasses) {
    public record Exchange(
            String id,
            String name,
            String region,
            String country,
            String timezone,
            String currency,
            List<String> assetClasses
    ) { }
}
