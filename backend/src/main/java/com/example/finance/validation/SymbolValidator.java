package com.example.finance.validation;

import com.example.finance.exception.InvalidInputException;

import java.util.regex.Pattern;

public final class SymbolValidator {

    private static final Pattern SYMBOL_PATTERN = Pattern.compile("^[A-Za-z0-9.\\-^=]{1,15}$");

    private SymbolValidator() {
    }

    public static String validate(String symbol) {
        if (symbol == null || symbol.isBlank()) {
            throw new InvalidInputException("Symbol must not be empty");
        }
        String trimmed = symbol.trim().toUpperCase();
        if (!SYMBOL_PATTERN.matcher(trimmed).matches()) {
            throw new InvalidInputException("Symbol '" + symbol + "' is not a valid ticker format");
        }
        return trimmed;
    }

    public static java.util.List<String> validateList(String commaSeparated, int maxSymbols) {
        if (commaSeparated == null || commaSeparated.isBlank()) {
            throw new InvalidInputException("At least one symbol is required");
        }
        String[] parts = commaSeparated.split(",");
        if (parts.length > maxSymbols) {
            throw new InvalidInputException("A maximum of " + maxSymbols + " symbols is supported per request");
        }
        return java.util.Arrays.stream(parts).map(SymbolValidator::validate).toList();
    }
}
