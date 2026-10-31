package com.example.finance.dto;

import java.time.Instant;
import java.util.List;

public record SystemHealth(
        String status,
        Instant timestamp,
        List<EndpointHealthDto> endpoints
) {
}
