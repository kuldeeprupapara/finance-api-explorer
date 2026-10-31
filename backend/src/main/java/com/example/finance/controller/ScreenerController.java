package com.example.finance.controller;

import com.example.finance.dto.screener.ScreenerRequest;
import com.example.finance.dto.screener.ScreenerResult;
import com.example.finance.service.ScreenerService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/api/market/screener")
public class ScreenerController {

    private final ScreenerService screenerService;

    public ScreenerController(ScreenerService screenerService) {
        this.screenerService = screenerService;
    }

    @PostMapping
    public Mono<ScreenerResult> screen(@Valid @RequestBody ScreenerRequest request) {
        return screenerService.screen(request);
    }
}
