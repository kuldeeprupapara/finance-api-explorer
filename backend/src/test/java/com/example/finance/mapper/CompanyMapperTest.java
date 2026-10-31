package com.example.finance.mapper;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class CompanyMapperTest {
    private final ObjectMapper json = new ObjectMapper();
    private final CompanyMapper mapper = new CompanyMapper();

    @Test
    void mapsYahooValuationFieldsWhenTheProviderReturnsRawValues() throws Exception {
        var response = json.readTree("""
                {"quoteSummary":{"result":[{"price":{"regularMarketPrice":{"raw":345.71}},
                "summaryDetail":{"marketCap":{"raw":5045353971712},"trailingPE":{"raw":39.64564},"forwardPE":{"raw":36.152866}}}]}}
                """);

        var summary = mapper.mapSummary(response, "AAPL");

        assertThat(summary.marketCap()).isEqualTo(5_045_353_971_712d);
        assertThat(summary.trailingPE()).isEqualTo(39.64564d);
        assertThat(summary.forwardPE()).isEqualTo(36.152866d);
    }

    @Test
    void mapsYahooIncomeStatementTimeseriesWhenTheProviderReturnsReportedValues() throws Exception {
        var response = json.readTree("""
                {"timeseries":{"result":[
                  {"annualTotalRevenue":[{"asOfDate":"2025-09-30","currencyCode":"USD","reportedValue":{"raw":416161000000}}]},
                  {"annualNetIncome":[{"asOfDate":"2025-09-30","currencyCode":"USD","reportedValue":{"raw":112010000000}}]},
                  {"annualOperatingIncome":[{"asOfDate":"2025-09-30","currencyCode":"USD","reportedValue":{"raw":133050000000}}]}
                ]}}
                """);

        var financials = mapper.mapFinancialTimeseries(response, "AAPL", "annual");

        assertThat(financials.totalRevenue()).extracting(value -> value.value()).containsExactly(416_161_000_000d);
        assertThat(financials.netIncome()).extracting(value -> value.value()).containsExactly(112_010_000_000d);
        assertThat(financials.operatingIncome()).extracting(value -> value.value()).containsExactly(133_050_000_000d);
    }
}
