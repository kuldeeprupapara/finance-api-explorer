package com.example.finance.mapper;

import com.example.finance.dto.ResponseMetadata;
import com.example.finance.dto.screener.ScreenerResult;
import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class ScreenerMapper {

    public ScreenerResult map(JsonNode root) {
        JsonNode result = JsonPaths.at(root, "finance", "result");
        JsonNode first = result != null && result.isArray() && result.size() > 0 ? result.get(0) : null;
        List<ScreenerResult.ScreenerResultItem> items = new ArrayList<>();
        long total = 0;
        if (first != null) {
            total = JsonPaths.longVal(first, "total") == null ? 0 : JsonPaths.longVal(first, "total");
            JsonNode quotes = first.path("quotes");
            if (quotes.isArray()) {
                for (JsonNode q : quotes) {
                    items.add(new ScreenerResult.ScreenerResultItem(
                            JsonPaths.text(q, "symbol"),
                            JsonPaths.text(q, "shortName"),
                            JsonPaths.number(q, "regularMarketPrice"),
                            JsonPaths.number(q, "regularMarketChangePercent"),
                            JsonPaths.longVal(q, "marketCap"),
                            JsonPaths.text(q, "fullExchangeName")
                    ));
                }
            }
        }
        return new ScreenerResult(total, items, ResponseMetadata.live());
    }
}
