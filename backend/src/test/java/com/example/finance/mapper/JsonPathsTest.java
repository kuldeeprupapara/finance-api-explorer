package com.example.finance.mapper;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class JsonPathsTest {
    private final ObjectMapper mapper = new ObjectMapper();

    @Test
    void rawValuesReturnNullWhenYahooOmitsTheField() throws Exception {
        var node = mapper.readTree("{\"summaryDetail\":{\"marketCap\":null,\"pe\":{}}}");

        assertThat(JsonPaths.raw(node, "summaryDetail", "marketCap")).isNull();
        assertThat(JsonPaths.raw(node, "summaryDetail", "pe")).isNull();
        assertThat(JsonPaths.rawLong(node, "summaryDetail", "marketCap")).isNull();
        assertThat(JsonPaths.rawLong(node, "summaryDetail", "pe")).isNull();
    }
}
