package com.example.finance.mapper;

import com.example.finance.dto.ResponseMetadata;
import com.example.finance.dto.company.OptionContract;
import com.example.finance.dto.company.OptionsChain;
import com.example.finance.exception.SymbolNotFoundException;
import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class OptionsMapper {

    public OptionsChain map(JsonNode root, String symbol) {
        JsonNode result = JsonPaths.at(root, "optionChain", "result");
        if (result == null || !result.isArray() || result.isEmpty()) {
            throw new SymbolNotFoundException(symbol);
        }
        JsonNode first = result.get(0);
        List<Long> expirations = new ArrayList<>();
        first.path("expirationDates").forEach(n -> expirations.add(n.asLong()));

        JsonNode optionsArray = first.path("options");
        JsonNode options = optionsArray.isArray() && optionsArray.size() > 0 ? optionsArray.get(0) : null;

        return new OptionsChain(
                symbol,
                JsonPaths.raw(first, "quote", "regularMarketPrice"),
                expirations,
                options == null ? null : JsonPaths.longVal(options, "expirationDate"),
                mapContracts(options == null ? null : options.path("calls")),
                mapContracts(options == null ? null : options.path("puts")),
                ResponseMetadata.live()
        );
    }

    private List<OptionContract> mapContracts(JsonNode contracts) {
        List<OptionContract> list = new ArrayList<>();
        if (contracts != null && contracts.isArray()) {
            for (JsonNode c : contracts) {
                list.add(new OptionContract(
                        JsonPaths.text(c, "contractSymbol"),
                        JsonPaths.raw(c, "strike"),
                        JsonPaths.raw(c, "lastPrice"),
                        JsonPaths.raw(c, "bid"),
                        JsonPaths.raw(c, "ask"),
                        JsonPaths.rawLong(c, "volume"),
                        JsonPaths.rawLong(c, "openInterest"),
                        JsonPaths.raw(c, "impliedVolatility"),
                        Boolean.TRUE.equals(JsonPaths.boolVal(c, "inTheMoney")),
                        JsonPaths.longVal(c, "expiration")
                ));
            }
        }
        return list;
    }
}
