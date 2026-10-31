package com.example.finance.controller;

import com.example.finance.dto.market.ChartResponse;
import com.example.finance.service.ChartService;
import com.example.finance.validation.ChartParamsValidator;
import com.example.finance.validation.SymbolValidator;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/api/market/chart")
public class ChartController {

    private final ChartService chartService;

    public ChartController(ChartService chartService) {
        this.chartService = chartService;
    }

    @GetMapping("/{symbol}")
    public Mono<ChartResponse> getChart(
            @PathVariable String symbol,
            @RequestParam(defaultValue = "1mo") String range,
            @RequestParam(defaultValue = "1d") String interval,
            @RequestParam(required = false) Long period1,
            @RequestParam(required = false) Long period2,
            @RequestParam(defaultValue = "false") boolean events,
            @RequestParam(defaultValue = "true") boolean includeAdjustedClose) {

        String validSymbol = SymbolValidator.validate(symbol);
        String validRange = ChartParamsValidator.validateRange(range);
        String validInterval = ChartParamsValidator.validateInterval(interval);
        ChartParamsValidator.validateCombination(validRange, validInterval);

        return chartService.getChart(validSymbol, validRange, validInterval, period1, period2, events, includeAdjustedClose);
    }
}
