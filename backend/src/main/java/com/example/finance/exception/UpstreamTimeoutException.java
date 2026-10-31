package com.example.finance.exception;

import org.springframework.http.HttpStatus;

public class UpstreamTimeoutException extends ApiException {
    public UpstreamTimeoutException(String message) {
        super(HttpStatus.GATEWAY_TIMEOUT, "UPSTREAM_TIMEOUT", message);
    }
}
