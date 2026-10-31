package com.example.finance.service;

import com.example.finance.config.YahooWebSocketProperties;
import com.example.finance.dto.market.StockQuote;
import com.example.finance.validation.SymbolValidator;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.SmartLifecycle;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Sinks;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.WebSocket;
import java.time.Duration;
import java.time.Instant;
import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ThreadLocalRandom;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;

/** Owns one Yahoo connection and fans decoded quotes out to local SSE consumers. */
@Component
public class YahooWebSocketClient implements SmartLifecycle {
    public enum StreamState { CONNECTED, SUBSCRIBED, STREAMING, STALE, DISCONNECTED }
    private static final Logger log = LoggerFactory.getLogger(YahooWebSocketClient.class);
    private final YahooWebSocketProperties properties;
    private final YahooPricingDecoder decoder;
    private final YahooQuoteIdentityEnricher identityEnricher;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    private final ScheduledExecutorService scheduler = Executors.newSingleThreadScheduledExecutor(r -> new Thread(r, "yahoo-websocket-reconnect"));
    private final Set<String> subscriptions = ConcurrentHashMap.newKeySet();
    private final ConcurrentHashMap<String, AtomicInteger> consumers = new ConcurrentHashMap<>();
    private final Sinks.Many<StockQuote> quotes = Sinks.many().multicast().directBestEffort();
    private final AtomicBoolean running = new AtomicBoolean();
    private final AtomicBoolean connecting = new AtomicBoolean();
    private final AtomicBoolean reconnectScheduled = new AtomicBoolean();
    private volatile WebSocket socket;
    private volatile int reconnectAttempts;
    private volatile StreamState streamState = StreamState.DISCONNECTED;
    private volatile Instant lastQuoteAt;
    private volatile Instant lastActivityAt;

    public YahooWebSocketClient(YahooWebSocketProperties properties, YahooPricingDecoder decoder,
                                YahooQuoteIdentityEnricher identityEnricher, ObjectMapper objectMapper) {
        this.properties = properties;
        this.decoder = decoder;
        this.identityEnricher = identityEnricher;
        this.objectMapper = objectMapper;
    }

    public Flux<StockQuote> stream(Collection<String> symbols) {
        List<String> validated = SymbolValidator.validateList(String.join(",", symbols), properties.maxSubscriptions());
        return Flux.defer(() -> {
            addSubscriptions(validated);
            return quotes.asFlux().filter(quote -> validated.contains(quote.symbol()))
                    .doFinally(signal -> removeSubscriptions(validated));
        });
    }

    public Set<String> activeSubscriptions() { return Set.copyOf(subscriptions); }
    public boolean isConnected() { return socket != null && !socket.isOutputClosed(); }
    public StreamState streamState() {
        if (streamState == StreamState.STREAMING && lastQuoteAt != null
                && lastQuoteAt.plusSeconds(properties.staleAfterSeconds()).isBefore(Instant.now())) return StreamState.STALE;
        return streamState;
    }

    @Override public void start() {
        if (!properties.enabled() || !running.compareAndSet(false, true)) return;
        addPersistentSubscriptions(properties.initialSubscriptions());
        connect();
        scheduler.scheduleWithFixedDelay(this::reconnectIfStale, properties.staleAfterSeconds(),
                properties.staleAfterSeconds(), TimeUnit.SECONDS);
    }
    @Override public void stop() { shutdown(); }
    @Override public boolean isRunning() { return running.get(); }
    @Override public boolean isAutoStartup() { return true; }
    @Override public int getPhase() { return Integer.MAX_VALUE; }

    private void addPersistentSubscriptions(Collection<String> symbols) {
        if (symbols == null || symbols.isEmpty()) return;
        subscriptions.addAll(SymbolValidator.validateList(String.join(",", symbols), properties.maxSubscriptions()));
    }
    private void addSubscriptions(Collection<String> symbols) {
        for (String symbol : symbols) consumers.computeIfAbsent(symbol, ignored -> new AtomicInteger()).incrementAndGet();
        Set<String> added = new LinkedHashSet<>();
        for (String symbol : symbols) if (subscriptions.add(symbol)) added.add(symbol);
        sendCommand("subscribe", added);
    }
    private void removeSubscriptions(Collection<String> symbols) {
        Set<String> removed = new LinkedHashSet<>();
        for (String symbol : symbols) {
            AtomicInteger count = consumers.get(symbol);
            if (count != null && count.decrementAndGet() <= 0) {
                consumers.remove(symbol, count);
                if (!properties.initialSubscriptions().contains(symbol) && subscriptions.remove(symbol)) removed.add(symbol);
            }
        }
        sendCommand("unsubscribe", removed);
    }

    private synchronized void connect() {
        reconnectScheduled.set(false);
        if (!running.get() || isConnected() || !connecting.compareAndSet(false, true)) return;
        httpClient.newWebSocketBuilder().buildAsync(URI.create(properties.url()), new Listener())
                .whenComplete((ws, error) -> {
                    connecting.set(false);
                    if (error != null) scheduleReconnect("handshake failed: " + error.getMessage());
                    else {
                        socket = ws;
                        reconnectAttempts = 0;
                        streamState = StreamState.CONNECTED;
                        log.info("Yahoo WebSocket CONNECTED: {}", properties.url());
                        sendCommand("subscribe", subscriptions);
                    }
                });
    }
    private void sendCommand(String command, Collection<String> symbols) {
        if (symbols.isEmpty() || !isConnected()) return;
        try {
            WebSocket current = socket;
            current.sendText(objectMapper.writeValueAsString(java.util.Map.of(command, symbols)), true)
                    .exceptionally(error -> { reconnect(current, "send failed: " + error.getMessage()); return null; });
            log.debug("Yahoo WebSocket {} sent for {} symbols", command, symbols.size());
            if ("subscribe".equals(command)) streamState = StreamState.SUBSCRIBED;
        } catch (JsonProcessingException e) { log.warn("Could not serialize Yahoo WebSocket {} command", command, e); }
    }
    private void scheduleReconnect(String reason) {
        reconnect(null, reason);
    }
    private void reconnect(WebSocket observedSocket, String reason) {
        if (observedSocket != null && observedSocket != socket) return;
        WebSocket current = socket;
        socket = null;
        streamState = StreamState.DISCONNECTED;
        if (!running.get()) return;
        if (current != null && current != observedSocket) current.abort();
        if (!reconnectScheduled.compareAndSet(false, true)) return;
        int attempt = ++reconnectAttempts;
        // The limit bounds exponential growth; it never disables recovery. A network
        // outage can outlive any fixed retry count, so continue at the capped delay.
        int exponent = Math.min(attempt - 1, Math.max(0, properties.reconnectLimit() - 1));
        long capped = Math.min(properties.maxReconnectDelayMs(), properties.initialReconnectDelayMs() * (1L << Math.min(exponent, 20)));
        long delay = ThreadLocalRandom.current().nextLong(Math.max(1, capped / 2), capped + 1);
        log.warn("Yahoo WebSocket reconnecting in {} ms (attempt {}): {}", delay, attempt, reason);
        scheduler.schedule(this::connect, delay, TimeUnit.MILLISECONDS);
    }
    private void reconnectIfStale() {
        if (!running.get() || !isConnected() || subscriptions.isEmpty()) return;
        Instant activity = lastActivityAt;
        if (activity != null && activity.plusSeconds(properties.staleAfterSeconds()).isAfter(Instant.now())) return;
        streamState = StreamState.STALE;
        reconnect(socket, "no Yahoo WebSocket activity within staleness threshold");
    }
    private void shutdown() {
        if (!running.compareAndSet(true, false)) return;
        WebSocket current = socket;
        socket = null;
        connecting.set(false);
        if (current != null) current.sendClose(WebSocket.NORMAL_CLOSURE, "Application shutdown");
        scheduler.shutdownNow();
    }
    @PreDestroy void destroy() { shutdown(); }

    private final class Listener implements WebSocket.Listener {
        private final StringBuilder pendingText = new StringBuilder();
        @Override public void onOpen(WebSocket ws) { WebSocket.Listener.super.onOpen(ws); ws.request(1); }
        @Override public CompletableFuture<?> onText(WebSocket ws, CharSequence data, boolean last) {
            pendingText.append(data);
            if (last) {
                String frame = pendingText.toString(); pendingText.setLength(0);
                lastActivityAt = Instant.now();
                decoder.decode(frame).ifPresentOrElse(quote -> identityEnricher.enrich(quote).subscribe(enriched -> {
                    lastQuoteAt = Instant.now();
                    streamState = StreamState.STREAMING;
                    quotes.tryEmitNext(enriched);
                }), () -> log.debug("Ignored non-pricing or invalid Yahoo WebSocket frame"));
            }
            ws.request(1); return CompletableFuture.completedFuture(null);
        }
        @Override public CompletableFuture<?> onClose(WebSocket ws, int statusCode, String reason) { reconnect(ws, "closed " + statusCode + ": " + reason); return CompletableFuture.completedFuture(null); }
        @Override public void onError(WebSocket ws, Throwable error) { reconnect(ws, "error: " + error.getMessage()); }
    }
}
