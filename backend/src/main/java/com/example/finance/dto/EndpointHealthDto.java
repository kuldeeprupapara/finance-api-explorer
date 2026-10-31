package com.example.finance.dto;

import com.example.finance.health.EndpointStatus;

import java.time.Instant;

public record EndpointHealthDto(
        String name,
        String applicationRoute,
        String upstreamRoute,
        EndpointStatus status,
        boolean requiresAuthentication,
        Instant lastSuccess,
        Instant lastAttempt,
        Integer lastHttpStatus,
        Long lastResponseDurationMs,
        String lastErrorSummary
) {
}
