package com.example.finance.exception;

import org.springframework.http.HttpStatus;

import java.util.Map;

public class UpstreamRateLimitedException extends ApiException {
    public UpstreamRateLimitedException(String message, Long retryAfterSeconds) {
        super(HttpStatus.TOO_MANY_REQUESTS, "UPSTREAM_RATE_LIMITED", message,
                retryAfterSeconds == null ? Map.of() : Map.of("retryAfterSeconds", retryAfterSeconds));
    }
}
