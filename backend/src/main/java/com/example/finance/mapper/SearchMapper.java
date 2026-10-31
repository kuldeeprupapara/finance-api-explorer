package com.example.finance.mapper;

import com.example.finance.dto.ResponseMetadata;
import com.example.finance.dto.market.SearchResult;
import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class SearchMapper {

    public SearchResult map(JsonNode root, String query) {
        JsonNode quotes = JsonPaths.at(root, "quotes");
        List<SearchResult.SearchResultItem> items = new ArrayList<>();
        if (quotes != null && quotes.isArray()) {
            for (JsonNode q : quotes) {
                items.add(new SearchResult.SearchResultItem(
                        JsonPaths.text(q, "symbol"),
                        JsonPaths.text(q, "shortname"),
                        JsonPaths.text(q, "longname"),
                        JsonPaths.text(q, "exchange"),
                        JsonPaths.text(q, "quoteType"),
                        JsonPaths.text(q, "typeDisp")
                ));
            }
        }
        return new SearchResult(query, items, ResponseMetadata.live());
    }
}
