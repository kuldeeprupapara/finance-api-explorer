package com.example.finance.exception;

import org.springframework.http.HttpStatus;

public class InvalidUpstreamResponseException extends ApiException {
    public InvalidUpstreamResponseException(String message) {
        super(HttpStatus.BAD_GATEWAY, "INVALID_UPSTREAM_RESPONSE", message);
    }
}
