package com.example.finance.service;

import com.example.finance.dto.market.StreamingStatus;
import com.example.finance.dto.market.StockQuote;
import com.example.finance.health.EndpointStatus;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.List;

/**
 * Bridges the backend-managed Yahoo WebSocket to browser-friendly SSE consumers.
 */
@Service
public class StreamingService {

    private final YahooWebSocketClient yahooWebSocketClient;

    public StreamingService(YahooWebSocketClient yahooWebSocketClient) {
        this.yahooWebSocketClient = yahooWebSocketClient;
    }

    public Mono<StreamingStatus> status() {
        YahooWebSocketClient.StreamState state = yahooWebSocketClient.streamState();
        return Mono.just(new StreamingStatus(
                state == YahooWebSocketClient.StreamState.STREAMING ? EndpointStatus.VERIFIED : EndpointStatus.AVAILABLE_WITH_LIMITATIONS,
                "server-sent-events",
                state + ": " + switch (state) {
                    case CONNECTED -> "Yahoo WebSocket handshake completed.";
                    case SUBSCRIBED -> "subscription request sent; awaiting a decoded quote.";
                    case STREAMING -> "decoded quotes are forwarded over SSE.";
                    case STALE -> "no decoded quote arrived within the staleness threshold.";
                    case DISCONNECTED -> "connection unavailable; bounded reconnect is active when enabled.";
                },
                List.copyOf(yahooWebSocketClient.activeSubscriptions())));
    }

    /** Source updates are forwarded as Yahoo publishes them. */
    public Flux<StockQuote> streamQuotes(List<String> symbols) {
        return yahooWebSocketClient.stream(symbols);
    }
}
