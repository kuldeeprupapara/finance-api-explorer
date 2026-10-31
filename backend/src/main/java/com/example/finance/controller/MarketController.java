package com.example.finance.controller;

import com.example.finance.dto.market.MarketSummary;
import com.example.finance.dto.market.MarketTime;
import com.example.finance.dto.market.TrendingResponse;
import com.example.finance.service.MarketService;
import com.example.finance.service.MarketRegistryService;
import com.example.finance.dto.market.MarketCoverage;
import com.example.finance.dto.market.MarketSession;
import com.example.finance.validation.RegionValidator;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Mono;

import java.util.List;

@RestController
@RequestMapping("/api/market")
public class MarketController {

    private final MarketService marketService;
    private final MarketRegistryService marketRegistryService;

    public MarketController(MarketService marketService, MarketRegistryService marketRegistryService) {
        this.marketService = marketService;
        this.marketRegistryService = marketRegistryService;
    }

    @GetMapping("/summary")
    public Mono<MarketSummary> summary(@RequestParam(defaultValue = "US") String region) {
        return marketService.getSummary(RegionValidator.validate(region));
    }

    @GetMapping("/time")
    public Mono<MarketTime> time() {
        return marketService.getTime();
    }

    @GetMapping("/coverage")
    public MarketCoverage coverage() {
        return marketRegistryService.coverage();
    }

    @GetMapping("/sessions")
    public List<MarketSession> sessions(@RequestParam(required = false) List<String> exchanges) {
        return marketRegistryService.sessions(exchanges);
    }

    @GetMapping("/trending")
    public Mono<TrendingResponse> trending(@RequestParam(defaultValue = "US") String region) {
        return marketService.getTrending(RegionValidator.validate(region));
    }
}
