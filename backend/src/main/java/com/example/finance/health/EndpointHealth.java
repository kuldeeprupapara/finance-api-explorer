package com.example.finance.health;

import java.time.Instant;
import java.util.concurrent.atomic.AtomicReference;

public final class EndpointHealth {

    private final String name;
    private final String applicationRoute;
    private final String upstreamRoute;
    private final boolean requiresAuthentication;
    private final AtomicReference<State> state;

    public EndpointHealth(String name, String applicationRoute, String upstreamRoute,
                           boolean requiresAuthentication, EndpointStatus initialStatus) {
        this.name = name;
        this.applicationRoute = applicationRoute;
        this.upstreamRoute = upstreamRoute;
        this.requiresAuthentication = requiresAuthentication;
        this.state = new AtomicReference<>(new State(initialStatus, null, null, null, null, null));
    }

    public void recordSuccess(int httpStatus, long durationMs) {
        state.updateAndGet(s -> new State(
                EndpointStatus.VERIFIED, Instant.now(), Instant.now(), httpStatus, durationMs, null));
    }

    public void recordFailure(EndpointStatus resultingStatus, Integer httpStatus, long durationMs, String errorSummary) {
        state.updateAndGet(s -> new State(
                resultingStatus, s.lastSuccess(), Instant.now(), httpStatus, durationMs, errorSummary));
    }

    public String name() { return name; }
    public String applicationRoute() { return applicationRoute; }
    public String upstreamRoute() { return upstreamRoute; }
    public boolean requiresAuthentication() { return requiresAuthentication; }
    public State snapshot() { return state.get(); }

    public record State(
            EndpointStatus status,
            Instant lastSuccess,
            Instant lastAttempt,
            Integer lastHttpStatus,
            Long lastResponseDurationMs,
            String lastErrorSummary
    ) {
    }
}
