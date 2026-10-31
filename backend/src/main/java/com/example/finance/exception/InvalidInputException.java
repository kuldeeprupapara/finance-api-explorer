package com.example.finance.exception;

import org.springframework.http.HttpStatus;

import java.util.Map;

public class InvalidInputException extends ApiException {
    public InvalidInputException(String message) {
        super(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", message);
    }

    public InvalidInputException(String message, Map<String, Object> details) {
        super(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", message, details);
    }
}
