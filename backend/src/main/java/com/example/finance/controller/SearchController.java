package com.example.finance.controller;

import com.example.finance.dto.market.SearchResult;
import com.example.finance.exception.InvalidInputException;
import com.example.finance.service.SearchService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/api/market/search")
public class SearchController {

    private final SearchService searchService;

    public SearchController(SearchService searchService) {
        this.searchService = searchService;
    }

    @GetMapping
    public Mono<SearchResult> search(@RequestParam("q") String query,
                                      @RequestParam(defaultValue = "10") int count) {
        if (query == null || query.isBlank()) {
            throw new InvalidInputException("Query parameter 'q' must not be empty");
        }
        if (count < 1 || count > 50) {
            throw new InvalidInputException("'count' must be between 1 and 50");
        }
        return searchService.search(query.trim(), count);
    }
}
