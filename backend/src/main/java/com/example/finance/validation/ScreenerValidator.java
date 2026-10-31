package com.example.finance.validation;

import com.example.finance.dto.screener.ScreenerRequest;
import com.example.finance.exception.InvalidInputException;

import java.util.Set;

/**
 * Explicit allow-list for the screener filter schema (spec section 11): we never
 * forward arbitrary client-supplied field/operator strings upstream unvalidated.
 */
public final class ScreenerValidator {

    private static final Set<String> ALLOWED_FIELDS = Set.of(
            "regularMarketPrice", "regularMarketChangePercent", "regularMarketVolume",
            "marketCap", "peRatio");

    private static final Set<String> ALLOWED_OPERATORS = Set.of("GT", "GTE", "LT", "LTE", "EQ", "BTWN");

    private static final Set<String> ALLOWED_QUOTE_TYPES = Set.of("EQUITY", "ETF", "INDEX", "MUTUALFUND");

    private ScreenerValidator() {
    }

    public static void validate(ScreenerRequest request) {
        RegionValidator.validate(request.region());

        if (!ALLOWED_QUOTE_TYPES.contains(request.quoteType())) {
            throw new InvalidInputException(
                    "Unsupported quoteType '" + request.quoteType() + "'. Valid values: " + ALLOWED_QUOTE_TYPES);
        }

        if (request.criteria() != null) {
            for (ScreenerRequest.ScreenerCriterion criterion : request.criteria()) {
                if (!ALLOWED_FIELDS.contains(criterion.field())) {
                    throw new InvalidInputException(
                            "Unsupported screener field '" + criterion.field() + "'. Valid values: " + ALLOWED_FIELDS);
                }
                if (!ALLOWED_OPERATORS.contains(criterion.operator())) {
                    throw new InvalidInputException(
                            "Unsupported screener operator '" + criterion.operator() + "'. Valid values: " + ALLOWED_OPERATORS);
                }
                validateNumericValue(criterion);
            }
        }
    }

    private static void validateNumericValue(ScreenerRequest.ScreenerCriterion criterion) {
        String[] values = "BTWN".equals(criterion.operator())
                ? criterion.value().split(",", -1)
                : new String[]{criterion.value()};
        if (("BTWN".equals(criterion.operator()) && values.length != 2)
                || java.util.Arrays.stream(values).anyMatch(value -> !isFiniteNumber(value))) {
            String expectation = "BTWN".equals(criterion.operator())
                    ? "two comma-separated numbers, for example '10,20'"
                    : "a finite number";
            throw new InvalidInputException("Screener value for '" + criterion.field() + "' must be " + expectation);
        }
    }

    private static boolean isFiniteNumber(String value) {
        try {
            return Double.isFinite(Double.parseDouble(value.trim()));
        } catch (RuntimeException ignored) {
            return false;
        }
    }
}
