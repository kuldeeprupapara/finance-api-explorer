package com.example.finance.mapper;

import com.example.finance.dto.ResponseMetadata;
import com.example.finance.dto.market.ChartResponse;
import com.example.finance.dto.market.CorporateAction;
import com.example.finance.dto.market.HistoricalCandle;
import com.example.finance.exception.InvalidUpstreamResponseException;
import com.example.finance.exception.SymbolNotFoundException;
import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class ChartMapper {

    public ChartResponse map(JsonNode root, String symbol, String range, String interval) {
        JsonNode chart = JsonPaths.at(root, "chart");
        if (chart == null) {
            throw new InvalidUpstreamResponseException("Yahoo chart response missing 'chart' node");
        }
        JsonNode errorNode = JsonPaths.at(chart, "error");
        if (errorNode != null && !errorNode.isNull()) {
            throw new SymbolNotFoundException(symbol);
        }
        JsonNode result = chart.path("result").isArray() && chart.path("result").size() > 0
                ? chart.path("result").get(0) : null;
        if (result == null) {
            throw new SymbolNotFoundException(symbol);
        }

        JsonNode meta = result.path("meta");
        List<Long> timestamps = toLongList(result.path("timestamp"));
        JsonNode quote = result.path("indicators").path("quote");
        JsonNode firstQuote = quote.isArray() && quote.size() > 0 ? quote.get(0) : null;
        JsonNode adjCloseNode = result.path("indicators").path("adjclose");
        JsonNode adjClose = adjCloseNode.isArray() && adjCloseNode.size() > 0 ? adjCloseNode.get(0).path("adjclose") : null;

        List<HistoricalCandle> candles = new ArrayList<>();
        for (int i = 0; i < timestamps.size(); i++) {
            candles.add(new HistoricalCandle(
                    timestamps.get(i),
                    numberAt(firstQuote, "open", i),
                    numberAt(firstQuote, "high", i),
                    numberAt(firstQuote, "low", i),
                    numberAt(firstQuote, "close", i),
                    adjClose != null && adjClose.isArray() && i < adjClose.size() && adjClose.get(i).isNumber()
                            ? adjClose.get(i).asDouble() : null,
                    longAt(firstQuote, "volume", i)
            ));
        }

        List<CorporateAction> dividends = new ArrayList<>();
        JsonNode divEvents = result.path("events").path("dividends");
        divEvents.properties().forEach(e -> dividends.add(new CorporateAction(
                e.getValue().path("date").asLong(), "DIVIDEND",
                e.getValue().path("amount").isMissingNode() ? null : e.getValue().path("amount").asDouble(),
                null, null)));

        List<CorporateAction> splits = new ArrayList<>();
        JsonNode splitEvents = result.path("events").path("splits");
        splitEvents.properties().forEach(e -> splits.add(new CorporateAction(
                e.getValue().path("date").asLong(), "SPLIT", null,
                e.getValue().path("numerator").isMissingNode() ? null : e.getValue().path("numerator").asInt(),
                e.getValue().path("denominator").isMissingNode() ? null : e.getValue().path("denominator").asInt())));

        return new ChartResponse(
                symbol,
                JsonPaths.text(meta, "currency"),
                JsonPaths.text(meta, "exchangeName"),
                JsonPaths.text(meta, "timezone"),
                JsonPaths.longVal(meta, "gmtoffset") == null ? 0 : JsonPaths.longVal(meta, "gmtoffset"),
                interval,
                range,
                candles,
                dividends,
                splits,
                ResponseMetadata.live()
        );
    }

    private static List<Long> toLongList(JsonNode arrayNode) {
        List<Long> result = new ArrayList<>();
        if (arrayNode.isArray()) {
            for (JsonNode n : arrayNode) {
                result.add(n.asLong());
            }
        }
        return result;
    }

    private static Double numberAt(JsonNode arrayHolder, String field, int index) {
        if (arrayHolder == null) return null;
        JsonNode arr = arrayHolder.path(field);
        if (!arr.isArray() || index >= arr.size() || !arr.get(index).isNumber()) return null;
        return arr.get(index).asDouble();
    }

    private static Long longAt(JsonNode arrayHolder, String field, int index) {
        if (arrayHolder == null) return null;
        JsonNode arr = arrayHolder.path(field);
        if (!arr.isArray() || index >= arr.size() || !arr.get(index).isNumber()) return null;
        return arr.get(index).asLong();
    }
}
