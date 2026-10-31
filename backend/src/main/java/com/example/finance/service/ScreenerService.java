package com.example.finance.service;

import com.example.finance.client.YahooFinanceClient;
import com.example.finance.dto.screener.ScreenerRequest;
import com.example.finance.dto.screener.ScreenerResult;
import com.example.finance.mapper.ScreenerMapper;
import com.example.finance.validation.ScreenerValidator;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ScreenerService {

    /** UI/API field names mapped to Yahoo screener's (different) query vocabulary. */
    private static final Map<String, String> YAHOO_FIELDS = Map.of(
            "regularMarketPrice", "intradayprice",
            "regularMarketChangePercent", "percentchange",
            "regularMarketVolume", "dayvolume",
            "marketCap", "intradaymarketcap",
            "peRatio", "peratio.lasttwelvemonths"
    );

    private final YahooFinanceClient client;
    private final ScreenerMapper mapper;

    public ScreenerService(YahooFinanceClient client, ScreenerMapper mapper) {
        this.client = client;
        this.mapper = mapper;
    }

    public Mono<ScreenerResult> screen(ScreenerRequest request) {
        ScreenerValidator.validate(request);
        return client.screener(toUpstreamPayload(request)).map(mapper::map);
    }

    /** Builds a bounded, explicitly-shaped payload -- never forwards arbitrary client JSON upstream. */
    private Map<String, Object> toUpstreamPayload(ScreenerRequest request) {
        List<Map<String, Object>> operands = new java.util.ArrayList<>();
        // Yahoo's top-level region is locale metadata; the actual market filter belongs in the query.
        operands.add(criterion("EQ", List.of("region", request.region().toLowerCase())));
        operands.addAll((request.criteria() == null ? List.<ScreenerRequest.ScreenerCriterion>of() : request.criteria())
                .stream()
                .map(c -> criterion(c.operator(), valueOperands(c)))
                .toList());

        Map<String, Object> query = new LinkedHashMap<>();
        query.put("operator", "AND");
        query.put("operands", operands);

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("size", request.size() == null ? 25 : Math.min(request.size(), 100));
        payload.put("offset", request.offset() == null ? 0 : request.offset());
        payload.put("sortField", "intradaymarketcap");
        payload.put("sortType", "desc");
        payload.put("quoteType", request.quoteType());
        payload.put("region", request.region());
        payload.put("userId", "");
        payload.put("userIdType", "guid");
        payload.put("query", query);
        return payload;
    }

    private static Map<String, Object> criterion(String operator, List<Object> operands) {
        Map<String, Object> criterion = new LinkedHashMap<>();
        criterion.put("operator", operator);
        criterion.put("operands", operands);
        return criterion;
    }

    private static List<Object> valueOperands(ScreenerRequest.ScreenerCriterion criterion) {
        String yahooField = YAHOO_FIELDS.get(criterion.field());
        if ("BTWN".equals(criterion.operator())) {
            String[] bounds = criterion.value().split(",", -1);
            return List.of(yahooField, Double.parseDouble(bounds[0].trim()), Double.parseDouble(bounds[1].trim()));
        }
        return List.of(yahooField, Double.parseDouble(criterion.value().trim()));
    }
}
