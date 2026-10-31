package com.example.finance.controller;

import com.example.finance.dto.market.StockQuote;
import com.example.finance.service.QuoteService;
import com.example.finance.validation.SymbolValidator;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Mono;

import java.util.List;

@RestController
@RequestMapping("/api/market")
public class QuoteController {

    private static final int MAX_SYMBOLS = 25;

    private final QuoteService quoteService;

    public QuoteController(QuoteService quoteService) {
        this.quoteService = quoteService;
    }

    @GetMapping("/quote/{symbol}")
    public Mono<StockQuote> getQuote(@PathVariable String symbol) {
        return quoteService.getQuote(SymbolValidator.validate(symbol));
    }

    @GetMapping("/quotes")
    public Mono<List<StockQuote>> getQuotes(@RequestParam String symbols,
                                             @RequestParam(defaultValue = "false") boolean fresh) {
        List<String> validated = SymbolValidator.validateList(symbols, MAX_SYMBOLS);
        return fresh ? quoteService.getLiveQuotes(validated) : quoteService.getQuotes(validated);
    }
}
