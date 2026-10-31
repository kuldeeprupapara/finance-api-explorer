package com.example.finance.mapper;

import com.example.finance.dto.market.ChartResponse;
import com.example.finance.exception.SymbolNotFoundException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ChartMapperTest {

    private final ChartMapper mapper = new ChartMapper();
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void mapsCandlesDividendsAndSplits() throws Exception {
        String json = """
                {
                  "chart": {
                    "result": [{
                      "meta": {"currency":"USD","exchangeName":"NMS","timezone":"America/New_York","gmtoffset":-14400},
                      "timestamp": [1700000000, 1700086400],
                      "indicators": {
                        "quote": [{
                          "open": [100.0, 101.0],
                          "high": [102.0, 103.0],
                          "low": [99.0, 100.5],
                          "close": [101.5, 102.5],
                          "volume": [1000000, 1100000]
                        }],
                        "adjclose": [{"adjclose": [101.5, 102.5]}]
                      },
                      "events": {
                        "dividends": {"1700000000": {"date": 1700000000, "amount": 0.24}},
                        "splits": {"1700086400": {"date": 1700086400, "numerator": 4, "denominator": 1}}
                      }
                    }],
                    "error": null
                  }
                }
                """;
        JsonNode root = objectMapper.readTree(json);

        ChartResponse response = mapper.map(root, "AAPL", "1mo", "1d");

        assertThat(response.symbol()).isEqualTo("AAPL");
        assertThat(response.currency()).isEqualTo("USD");
        assertThat(response.candles()).hasSize(2);
        assertThat(response.candles().get(0).open()).isEqualTo(100.0);
        assertThat(response.candles().get(1).close()).isEqualTo(102.5);
        assertThat(response.dividends()).hasSize(1);
        assertThat(response.dividends().get(0).dividendAmount()).isEqualTo(0.24);
        assertThat(response.splits()).hasSize(1);
        assertThat(response.splits().get(0).splitNumerator()).isEqualTo(4);
        assertThat(response.metadata().source()).isEqualTo("REAL");
    }

    @Test
    void handlesMissingOhlcvValuesGracefully() throws Exception {
        String json = """
                {
                  "chart": {
                    "result": [{
                      "meta": {"currency":"USD"},
                      "timestamp": [1700000000],
                      "indicators": {
                        "quote": [{"open": [null], "high": [null], "low": [null], "close": [null], "volume": [null]}]
                      }
                    }]
                  }
                }
                """;
        JsonNode root = objectMapper.readTree(json);

        ChartResponse response = mapper.map(root, "AAPL", "1d", "1d");

        assertThat(response.candles()).hasSize(1);
        assertThat(response.candles().get(0).open()).isNull();
        assertThat(response.candles().get(0).volume()).isNull();
    }

    @Test
    void throwsSymbolNotFoundWhenUpstreamReportsError() throws Exception {
        String json = """
                {"chart": {"result": null, "error": {"code":"Not Found","description":"No data found"}}}
                """;
        JsonNode root = objectMapper.readTree(json);

        assertThatThrownBy(() -> mapper.map(root, "BOGUS", "1mo", "1d"))
                .isInstanceOf(SymbolNotFoundException.class);
    }
}
