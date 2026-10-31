package com.example.finance.dto.market;

import com.example.finance.health.EndpointStatus;

import java.util.List;

public record StreamingStatus(
        EndpointStatus status,
        String transport,
        String message,
        List<String> activeSubscriptions
) {
}
