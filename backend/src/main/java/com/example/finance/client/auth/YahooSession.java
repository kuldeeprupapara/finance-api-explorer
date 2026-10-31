package com.example.finance.client.auth;

import java.time.Instant;

public record YahooSession(String cookieHeader, String crumb, Instant fetchedAt) {
}
