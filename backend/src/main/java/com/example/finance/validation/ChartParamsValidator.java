package com.example.finance.validation;

import com.example.finance.exception.InvalidInputException;

import java.util.Set;

public final class ChartParamsValidator {

    private static final Set<String> VALID_RANGES = Set.of(
            "1d", "5d", "1mo", "3mo", "6mo", "1y", "2y", "5y", "10y", "ytd", "max");

    private static final Set<String> VALID_INTERVALS = Set.of(
            "1m", "2m", "5m", "15m", "30m", "60m", "90m", "1h", "1d", "5d", "1wk", "1mo", "3mo");

    private static final Set<String> INTRADAY_INTERVALS = Set.of(
            "1m", "2m", "5m", "15m", "30m", "60m", "90m", "1h");

    private ChartParamsValidator() {
    }

    public static String validateRange(String range) {
        String normalized = range == null ? "1mo" : range.toLowerCase();
        if (!VALID_RANGES.contains(normalized)) {
            throw new InvalidInputException("Unsupported range '" + range + "'. Valid values: " + VALID_RANGES);
        }
        return normalized;
    }

    public static String validateInterval(String interval) {
        String normalized = interval == null ? "1d" : interval.toLowerCase();
        if (!VALID_INTERVALS.contains(normalized)) {
            throw new InvalidInputException("Unsupported interval '" + interval + "'. Valid values: " + VALID_INTERVALS);
        }
        return normalized;
    }

    public static void validateCombination(String range, String interval) {
        if (INTRADAY_INTERVALS.contains(interval) && Set.of("5y", "10y", "max", "ytd").contains(range)) {
            throw new InvalidInputException(
                    "Interval '" + interval + "' is not supported for range '" + range + "' (intraday data has limited history)");
        }
    }
}
