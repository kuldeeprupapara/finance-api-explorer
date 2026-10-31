package com.example.finance.service;

import com.example.finance.dto.EndpointHealthDto;
import com.example.finance.dto.SystemHealth;
import com.example.finance.health.EndpointHealth;
import com.example.finance.health.EndpointRegistry;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;

@Service
public class HealthService {

    private final EndpointRegistry registry;

    public HealthService(EndpointRegistry registry) {
        this.registry = registry;
    }

    public List<EndpointHealthDto> endpointStatuses() {
        return registry.listAll().stream()
                .sorted(Comparator.comparing(EndpointHealth::name))
                .map(this::toDto)
                .toList();
    }

    public SystemHealth systemHealth() {
        return new SystemHealth("UP", Instant.now(), endpointStatuses());
    }

    private EndpointHealthDto toDto(EndpointHealth health) {
        EndpointHealth.State state = health.snapshot();
        return new EndpointHealthDto(
                health.name(),
                health.applicationRoute(),
                health.upstreamRoute(),
                state.status(),
                health.requiresAuthentication(),
                state.lastSuccess(),
                state.lastAttempt(),
                state.lastHttpStatus(),
                state.lastResponseDurationMs(),
                state.lastErrorSummary()
        );
    }
}
