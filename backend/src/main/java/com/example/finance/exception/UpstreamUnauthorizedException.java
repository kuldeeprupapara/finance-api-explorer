package com.example.finance.exception;

import org.springframework.http.HttpStatus;

public class UpstreamUnauthorizedException extends ApiException {
    public UpstreamUnauthorizedException(String message) {
        super(HttpStatus.BAD_GATEWAY, "UPSTREAM_UNAUTHORIZED", message);
    }
}
