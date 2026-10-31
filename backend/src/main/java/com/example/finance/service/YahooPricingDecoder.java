package com.example.finance.service;

import com.example.finance.dto.ResponseMetadata;
import com.example.finance.dto.market.StockQuote;
import com.example.finance.yahoo.proto.PricingData;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.google.protobuf.InvalidProtocolBufferException;
import org.springframework.stereotype.Component;

import java.util.Base64;
import java.util.Optional;

/** Decodes the JSON envelope and protobuf payload used by Yahoo's unofficial stream. */
@Component
public class YahooPricingDecoder {
    private final ObjectMapper objectMapper;

    public YahooPricingDecoder(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public Optional<StockQuote> decode(String frame) {
        try {
            JsonNode envelope = objectMapper.readTree(frame);
            if (!"pricing".equals(envelope.path("type").asText()) || !envelope.hasNonNull("message")) {
                return Optional.empty();
            }
            byte[] payload = Base64.getDecoder().decode(envelope.get("message").asText());
            return Optional.of(toQuote(PricingData.parseFrom(payload)));
        } catch (IllegalArgumentException | InvalidProtocolBufferException | com.fasterxml.jackson.core.JsonProcessingException ex) {
            return Optional.empty();
        }
    }

    private StockQuote toQuote(PricingData value) {
        return new StockQuote(
                emptyToNull(value.getId()), emptyToNull(value.getShortName()), null,
                emptyToNull(value.getCurrency()), emptyToNull(value.getExchange()), marketState(value.getMarketHours()),
                unavailableFloat(value.getPrice()), unavailableFloat(value.getPreviousClose()), unavailableFloat(value.getChange()),
                unavailableFloat(value.getChangePercent()), unavailableFloat(value.getDayHigh()), unavailableFloat(value.getDayLow()),
                unavailableFloat(value.getOpenPrice()), value.getDayVolume() == 0 ? null : value.getDayVolume(),
                value.getTime() == 0 ? null : value.getTime(), false, ResponseMetadata.live(),
                unavailableFloat(value.getBid()), unavailableFloat(value.getAsk()));
    }

    private static String marketState(int marketHours) {
        return switch (marketHours) {
            case 1 -> "PRE";
            case 2 -> "REGULAR";
            case 3 -> "POST";
            default -> "UNKNOWN";
        };
    }

    private static String emptyToNull(String value) { return value.isBlank() ? null : value; }
    private static Double unavailableFloat(float value) { return value == 0f ? null : (double) value; }
}
