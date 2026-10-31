package com.example.finance.dto;

import java.time.Instant;

public record ResponseMetadata(
        String source,
        Instant fetchedAt,
        boolean cached,
        boolean stale
) {
    public static ResponseMetadata live() {
        return new ResponseMetadata("REAL", Instant.now(), false, false);
    }

    public ResponseMetadata asCached() {
        return new ResponseMetadata(source, fetchedAt, true, stale);
    }
}
