package com.example.finance.controller;

import com.example.finance.dto.company.*;
import com.example.finance.service.CompanyService;
import com.example.finance.validation.SymbolValidator;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/api/company")
public class CompanyController {

    private final CompanyService companyService;

    public CompanyController(CompanyService companyService) {
        this.companyService = companyService;
    }

    @GetMapping("/{symbol}/summary")
    public Mono<CompanySummary> summary(@PathVariable String symbol) {
        return companyService.getSummary(SymbolValidator.validate(symbol));
    }

    @GetMapping("/{symbol}/financials")
    public Mono<FinancialStatement> financials(@PathVariable String symbol,
                                                @RequestParam(defaultValue = "annual") String period) {
        return companyService.getFinancials(SymbolValidator.validate(symbol), period);
    }

    @GetMapping("/{symbol}/options")
    public Mono<OptionsChain> options(@PathVariable String symbol,
                                       @RequestParam(required = false) Long expiration) {
        return companyService.getOptions(SymbolValidator.validate(symbol), expiration);
    }

    @GetMapping("/{symbol}/profile")
    public Mono<CompanyProfile> profile(@PathVariable String symbol) {
        return companyService.getProfile(SymbolValidator.validate(symbol));
    }

    @GetMapping("/{symbol}/holders")
    public Mono<HolderInfo> holders(@PathVariable String symbol) {
        return companyService.getHolders(SymbolValidator.validate(symbol));
    }

    @GetMapping("/{symbol}/sustainability")
    public Mono<SustainabilityScore> sustainability(@PathVariable String symbol) {
        return companyService.getSustainability(SymbolValidator.validate(symbol));
    }
}
