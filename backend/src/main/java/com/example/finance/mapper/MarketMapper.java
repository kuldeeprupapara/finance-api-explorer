package com.example.finance.mapper;

import com.example.finance.dto.ResponseMetadata;
import com.example.finance.dto.market.MarketSummary;
import com.example.finance.dto.market.MarketTime;
import com.example.finance.dto.market.TrendingResponse;
import com.example.finance.dto.market.TrendingSymbol;
import com.example.finance.dto.market.StockQuote;
import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;

@Component
public class MarketMapper {

    public MarketSummary mapSummary(JsonNode root, String region) {
        JsonNode results = JsonPaths.at(root, "marketSummaryResponse", "result");
        List<MarketSummary.MarketIndex> indices = new ArrayList<>();
        if (results != null && results.isArray()) {
            for (JsonNode r : results) {
                indices.add(new MarketSummary.MarketIndex(
                        JsonPaths.text(r, "symbol"),
                        JsonPaths.text(r, "shortName"),
                        // marketSummary uses Yahoo's {raw, fmt} values, unlike
                        // the normal quote endpoint which often uses numbers.
                        // JsonPaths.raw supports both forms.
                        JsonPaths.raw(r, "regularMarketPrice"),
                        JsonPaths.raw(r, "regularMarketChange"),
                        JsonPaths.raw(r, "regularMarketChangePercent"),
                        JsonPaths.text(r, "marketState")
                ));
            }
        }
        return new MarketSummary(region, indices, ResponseMetadata.live());
    }

    public MarketTime mapTime(JsonNode root) {
        // Current Yahoo response: finance.marketTimes[].marketTime[].  The old
        // marketTime.result response has been retired, but is retained here as
        // a compatibility fallback for cached/proxied responses.
        JsonNode markets = JsonPaths.at(root, "finance", "marketTimes");
        JsonNode market = firstItem(markets);
        JsonNode schedule = market == null ? null : firstItem(market.path("marketTime"));
        if (schedule != null) {
            Long serverTime = epochSeconds(schedule.path("time"));
            Long opens = epochSeconds(schedule.path("open"));
            Long closes = epochSeconds(schedule.path("close"));
            return new MarketTime(
                    marketLabel(first(JsonPaths.text(market, "id"), JsonPaths.text(schedule, "id"))),
                    marketState(schedule, serverTime, opens, closes),
                    serverTime,
                    timezone(schedule),
                    ResponseMetadata.live()
            );
        }

        JsonNode legacy = firstItem(JsonPaths.at(root, "marketTime", "result"));
        JsonNode first = legacy == null ? root : legacy;
        return new MarketTime(
                JsonPaths.text(first, "exchange"),
                JsonPaths.text(first, "marketState"),
                JsonPaths.longVal(first, "time"),
                JsonPaths.text(first, "timezone"),
                ResponseMetadata.live()
        );
    }

    public TrendingResponse mapTrending(JsonNode root, String region) {
        JsonNode results = JsonPaths.at(root, "finance", "result");
        List<TrendingSymbol> symbols = new ArrayList<>();
        if (results != null && results.isArray() && results.size() > 0) {
            JsonNode quotes = results.get(0).path("quotes");
            if (quotes.isArray()) {
                for (JsonNode q : quotes) {
                    symbols.add(new TrendingSymbol(
                            JsonPaths.text(q, "symbol"),
                            JsonPaths.text(q, "shortName"),
                            JsonPaths.number(q, "regularMarketPrice"),
                            JsonPaths.number(q, "regularMarketChangePercent")
                    ));
                }
            }
        }
        return new TrendingResponse(region, symbols, ResponseMetadata.live());
    }

    public TrendingSymbol mergeTrendingQuote(TrendingSymbol discovered, StockQuote quote) {
        if (quote == null) return discovered;
        return new TrendingSymbol(
                discovered.symbol(), first(discovered.shortName(), quote.shortName(), quote.longName()),
                quote.regularMarketPrice() != null ? quote.regularMarketPrice() : discovered.regularMarketPrice(),
                quote.changePercent() != null ? quote.changePercent() : discovered.changePercent());
    }

    private static String first(String... values) {
        for (String value : values) if (value != null && !value.isBlank()) return value;
        return null;
    }

    private static JsonNode firstItem(JsonNode node) {
        return node != null && node.isArray() && !node.isEmpty() ? node.get(0) : null;
    }

    private static String timezone(JsonNode schedule) {
        JsonNode timezone = firstItem(schedule.path("timezone"));
        return first(
                JsonPaths.text(timezone, "long"),
                JsonPaths.text(timezone, "short"),
                JsonPaths.text(schedule, "timezone"),
                "Unknown timezone"
        );
    }

    private static String marketLabel(String id) {
        if (id == null || id.isBlank()) return "US Market";
        if ("us_market".equalsIgnoreCase(id)) return "US Market";
        return id.replace('_', ' ');
    }

    private static String marketState(JsonNode schedule, Long serverTime, Long opens, Long closes) {
        String supplied = first(JsonPaths.text(schedule, "marketState"), JsonPaths.text(schedule, "state"));
        if (supplied != null) return supplied;
        if (serverTime != null && opens != null && closes != null) {
            return serverTime >= opens && serverTime <= closes ? "REGULAR" : "CLOSED";
        }
        return "UNKNOWN";
    }

    private static Long epochSeconds(JsonNode value) {
        if (value == null || value.isNull()) return null;
        if (value.isNumber()) return normaliseEpoch(value.asLong());
        String text = value.asText(null);
        if (text == null || text.isBlank()) return null;
        try {
            return normaliseEpoch(Long.parseLong(text));
        } catch (NumberFormatException ignored) {
            // Yahoo's markettime endpoint returns ISO-8601 text values.
        }
        try {
            return Instant.parse(text).getEpochSecond();
        } catch (RuntimeException ignored) {
            // An offset timestamp is also a valid representation from Yahoo.
        }
        try {
            return OffsetDateTime.parse(text).toInstant().getEpochSecond();
        } catch (RuntimeException ignored) {
            return null;
        }
    }

    private static long normaliseEpoch(long value) {
        return value >= 1_000_000_000_000L ? value / 1_000 : value;
    }
}
