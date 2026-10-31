package com.example.finance.exception;

import org.springframework.http.HttpStatus;

public class SymbolNotFoundException extends ApiException {
    public SymbolNotFoundException(String symbol) {
        super(HttpStatus.NOT_FOUND, "SYMBOL_NOT_FOUND", "No data found for symbol '" + symbol + "'");
    }
}
