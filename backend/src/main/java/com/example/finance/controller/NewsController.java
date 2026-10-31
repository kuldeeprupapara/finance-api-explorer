package com.example.finance.controller;

import com.example.finance.dto.market.NewsFeed;
import com.example.finance.exception.InvalidInputException;
import com.example.finance.service.NewsService;
import com.example.finance.validation.RegionValidator;
import com.example.finance.validation.SymbolValidator;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/api/news")
public class NewsController {
    private final NewsService service;
    public NewsController(NewsService service) { this.service = service; }
    @GetMapping
    public Mono<NewsFeed> news(@RequestParam(required = false) String symbol, @RequestParam(required = false) String region,
                                @RequestParam(defaultValue = "6") int limit) {
        if (limit < 1 || limit > 10) throw new InvalidInputException("'limit' must be between 1 and 10");
        if ((symbol == null || symbol.isBlank()) == (region == null || region.isBlank())) throw new InvalidInputException("Provide exactly one of 'symbol' or 'region'");
        return symbol != null && !symbol.isBlank() ? service.asset(SymbolValidator.validate(symbol), limit) : service.market(RegionValidator.validate(region), limit);
    }
}
