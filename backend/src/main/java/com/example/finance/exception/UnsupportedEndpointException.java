package com.example.finance.exception;

import org.springframework.http.HttpStatus;

public class UnsupportedEndpointException extends ApiException {
    public UnsupportedEndpointException(String endpointName) {
        super(HttpStatus.NOT_IMPLEMENTED, "UNSUPPORTED_ENDPOINT",
                "Endpoint '" + endpointName + "' is not currently supported by the upstream integration");
    }
}
