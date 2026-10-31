package com.example.finance.service;

import com.example.finance.cache.CacheNames;
import com.example.finance.client.YahooFinanceClient;
import com.example.finance.dto.company.*;
import com.example.finance.mapper.CompanyMapper;
import com.example.finance.mapper.OptionsMapper;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

@Service
public class CompanyService {

    private final YahooFinanceClient client;
    private final CompanyMapper companyMapper;
    private final OptionsMapper optionsMapper;

    public CompanyService(YahooFinanceClient client, CompanyMapper companyMapper, OptionsMapper optionsMapper) {
        this.client = client;
        this.companyMapper = companyMapper;
        this.optionsMapper = optionsMapper;
    }

    @Cacheable(cacheNames = CacheNames.FUNDAMENTALS, key = "'summary:' + #symbol")
    public Mono<CompanySummary> getSummary(String symbol) {
        return client.getQuoteSummary(symbol, "price,summaryDetail")
                .map(json -> companyMapper.mapSummary(json, symbol));
    }

    @Cacheable(cacheNames = CacheNames.FUNDAMENTALS, key = "'profile:' + #symbol")
    public Mono<CompanyProfile> getProfile(String symbol) {
        return client.getQuoteSummary(symbol, "assetProfile,price")
                .map(json -> companyMapper.mapProfile(json, symbol));
    }

    @Cacheable(cacheNames = CacheNames.FUNDAMENTALS, key = "'financials:' + #symbol + ':' + #period")
    public Mono<FinancialStatement> getFinancials(String symbol, String period) {
        client.getFundamentalsTimeseries(symbol,period).subscribe(System.out::println);
        return client.getFundamentalsTimeseries(symbol, period)
                .map(json -> companyMapper.mapFinancialTimeseries(json, symbol, period));
    }

    @Cacheable(cacheNames = CacheNames.FUNDAMENTALS, key = "'options:' + #symbol + ':' + #date")
    public Mono<OptionsChain> getOptions(String symbol, Long date) {
        return client.getOptions(symbol, date).map(json -> optionsMapper.map(json, symbol));
    }

    @Cacheable(cacheNames = CacheNames.FUNDAMENTALS, key = "'holders:' + #symbol")
    public Mono<HolderInfo> getHolders(String symbol) {
        String modules = "majorHoldersBreakdown,institutionOwnership,fundOwnership";
        return client.getQuoteSummary(symbol, modules).map(json -> companyMapper.mapHolders(json, symbol));
    }

    @Cacheable(cacheNames = CacheNames.FUNDAMENTALS, key = "'sustainability:' + #symbol")
    public Mono<SustainabilityScore> getSustainability(String symbol) {
        return client.getQuoteSummary(symbol, "esgScores").map(json -> companyMapper.mapSustainability(json, symbol));
    }
}
