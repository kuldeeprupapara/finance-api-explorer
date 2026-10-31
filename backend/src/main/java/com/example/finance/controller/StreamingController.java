package com.example.finance.controller;

import com.example.finance.dto.market.StreamingStatus;
import com.example.finance.dto.market.StockQuote;
import com.example.finance.service.StreamingService;
import com.example.finance.validation.SymbolValidator;
import org.springframework.http.MediaType;
import org.springframework.http.codec.ServerSentEvent;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.Duration;

import java.util.List;
import java.util.concurrent.atomic.AtomicLong;

@RestController
@RequestMapping("/api/market/streaming")
public class StreamingController {

    private static final int MAX_SYMBOLS = 25;
    private final StreamingService streamingService;

    public StreamingController(StreamingService streamingService) {
        this.streamingService = streamingService;
    }

    @GetMapping("/status")
    public Mono<StreamingStatus> status() {
        return streamingService.status();
    }

    @GetMapping(value = {"", "/quotes"}, produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<ServerSentEvent<StockQuote>> streamQuotes(
            @RequestParam String symbols) {

        List<String> validatedSymbols = SymbolValidator.validateList(symbols, MAX_SYMBOLS);

        AtomicLong eventSequence = new AtomicLong();

        Flux<ServerSentEvent<StockQuote>> quotes = streamingService.streamQuotes(validatedSymbols)
                .map(quote -> ServerSentEvent.<StockQuote>builder()
                        .id(Long.toString(eventSequence.incrementAndGet()))
                        .event("quote")
                        .data(quote)
                        .build());
        // Keep SSE connections alive through Vite/reverse proxies during quiet markets.
        Flux<ServerSentEvent<StockQuote>> keepAlive = Flux.interval(Duration.ofSeconds(15))
                .map(ignored -> ServerSentEvent.<StockQuote>builder().event("heartbeat").build());
        return Flux.merge(quotes, keepAlive);
    }
}
