package com.example.finance.exception;

import org.springframework.http.HttpStatus;

public class UpstreamForbiddenException extends ApiException {
    public UpstreamForbiddenException(String message) {
        super(HttpStatus.BAD_GATEWAY, "UPSTREAM_FORBIDDEN", message);
    }
}
