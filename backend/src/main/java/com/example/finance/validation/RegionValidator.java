package com.example.finance.validation;

import com.example.finance.exception.InvalidInputException;

import java.util.Set;

public final class RegionValidator {

    private static final Set<String> VALID_REGIONS = Set.of("US", "GB", "IN", "CA", "AU", "DE", "FR", "JP", "HK", "SG");

    private RegionValidator() {
    }

    public static String validate(String region) {
        String normalized = region == null ? "US" : region.trim().toUpperCase();
        if (!VALID_REGIONS.contains(normalized)) {
            throw new InvalidInputException("Unsupported region '" + region + "'. Valid values: " + VALID_REGIONS);
        }
        return normalized;
    }
}
