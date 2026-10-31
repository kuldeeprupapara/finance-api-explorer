package com.example.finance.controller;

import com.example.finance.FinanceApplication;
import com.example.finance.client.YahooFinanceClient;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.reactive.server.WebTestClient;
import reactor.core.publisher.Mono;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.util.List;
import java.util.Map;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;

/**
 * Hits every documented REST route with the Yahoo client replaced by a mock returning
 * canned-but-realistic upstream payloads. This exercises the full controller -> service
 * -> mapper chain (the real code path, not a shortcut) without needing network access --
 * a cheap "no dead routes" regression guard now that there is no mock-data mode to fall
 * back on.
 */
@SpringBootTest(classes = FinanceApplication.class, webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class RoutingSmokeTest {

    @Autowired
    private WebTestClient webTestClient;

    @MockBean
    private YahooFinanceClient yahooFinanceClient;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @BeforeEach
    void stubUpstream() {
        when(yahooFinanceClient.getChart(anyString(), anyString(), anyString(), any(), any(), anyBoolean(), anyBoolean()))
                .thenReturn(json("""
                        {"chart":{"result":[{"meta":{"currency":"USD","exchangeName":"NMS"},"timestamp":[1700000000],
                        "indicators":{"quote":[{"open":[1.0],"high":[2.0],"low":[0.5],"close":[1.5],"volume":[100]}]}}]}}
                        """));

        when(yahooFinanceClient.search(anyString(), anyInt())).thenReturn(json("""
                {"quotes":[{"symbol":"AAPL","shortname":"Apple Inc.","longname":"Apple Inc.","exchange":"NMS",
                "quoteType":"EQUITY","typeDisp":"Equity"}]}
                """));

        when(yahooFinanceClient.searchNews(anyString(), anyInt())).thenReturn(json("""
                {"news":[{"uuid":"headline-1","title":"Apple market update","publisher":"Example News",
                "link":"https://example.com/apple","providerPublishTime":1700000000,"relatedTickers":["AAPL"]}]}
                """));

        when(yahooFinanceClient.getQuotes(anyString())).thenReturn(json("""
                {"quoteResponse":{"result":[{"symbol":"AAPL","shortName":"Apple Inc.","currency":"USD",
                "fullExchangeName":"NMS","marketState":"REGULAR","regularMarketPrice":150.0,
                "regularMarketPreviousClose":149.0,"regularMarketChange":1.0,"regularMarketChangePercent":0.67,
                "regularMarketDayHigh":151.0,"regularMarketDayLow":148.0,"regularMarketOpen":149.5,
                "regularMarketVolume":1000000,"regularMarketTime":1700000000}]}}
                """));

        when(yahooFinanceClient.getQuoteSummary(anyString(), anyString())).thenReturn(json("""
                {"quoteSummary":{"result":[{
                  "price":{"shortName":"Apple Inc.","longName":"Apple Inc.","currency":"USD","exchangeName":"NMS",
                    "regularMarketPrice":{"raw":150.0},"regularMarketPreviousClose":{"raw":149.0}},
                  "summaryDetail":{"marketCap":{"raw":2500000000000},"trailingPE":{"raw":28.0},"forwardPE":{"raw":25.0},
                    "dividendYield":{"raw":0.005},"fiftyTwoWeekHigh":{"raw":200.0},"fiftyTwoWeekLow":{"raw":120.0},
                    "averageVolume":{"raw":50000000}},
                  "assetProfile":{"sector":"Technology","industry":"Consumer Electronics","website":"https://example.com",
                    "address1":"1 Infinite Loop","city":"Cupertino","country":"United States","fullTimeEmployees":164000,
                    "longBusinessSummary":"Test summary."},
                  "incomeStatementHistory":{"incomeStatementHistory":[{"endDate":{"raw":1700000000},"totalRevenue":{"raw":90000000000},
                    "netIncome":{"raw":20000000000},"operatingIncome":{"raw":25000000000}}]},
                  "incomeStatementHistoryQuarterly":{"incomeStatementHistory":[]},
                  "financialData":{"profitMargins":{"raw":0.24},"returnOnEquity":{"raw":1.4}},
                  "majorHoldersBreakdown":{"insidersPercentHeld":{"raw":0.07},"institutionsPercentHeld":{"raw":0.6}},
                  "institutionOwnership":{"ownershipList":[{"organization":"Vanguard","position":{"raw":1000000},
                    "pctHeld":{"raw":0.08},"reportDate":{"raw":1700000000}}]},
                  "fundOwnership":{"ownershipList":[]},
                  "esgScores":{"totalEsg":{"raw":18.0},"environmentScore":{"raw":6.0},"socialScore":{"raw":5.0},
                    "governanceScore":{"raw":7.0},"peerGroup":"Technology","ratingMonth":{"raw":1700000000}}
                }]}}
                """));

        when(yahooFinanceClient.getFundamentalsTimeseries(anyString(), anyString())).thenReturn(json("""
                {"timeseries":{"result":[
                  {"annualTotalRevenue":[{"asOfDate":"2023-09-30","periodType":"12M","currencyCode":"USD","reportedValue":{"raw":383285000000}}]},
                  {"annualNetIncome":[{"asOfDate":"2023-09-30","periodType":"12M","currencyCode":"USD","reportedValue":{"raw":96995000000}}]},
                  {"annualOperatingIncome":[{"asOfDate":"2023-09-30","periodType":"12M","currencyCode":"USD","reportedValue":{"raw":114301000000}}]},
                  {"annualEBITDA":[{"asOfDate":"2023-09-30","periodType":"12M","currencyCode":"USD","reportedValue":{"raw":125820000000}}]},
                  {"annualFreeCashFlow":[{"asOfDate":"2023-09-30","periodType":"12M","currencyCode":"USD","reportedValue":{"raw":99584000000}}]}
                ]}}
                """));

        when(yahooFinanceClient.getOptions(anyString(), any())).thenReturn(json("""
                {"optionChain":{"result":[{"quote":{"regularMarketPrice":150.0},
                "expirationDates":[1700000000],
                "options":[{"expirationDate":1700000000,"calls":[],"puts":[]}]}]}}
                """));

        when(yahooFinanceClient.getMarketSummary(anyString())).thenReturn(json("""
                {"marketSummaryResponse":{"result":[{"symbol":"^GSPC","shortName":"S&P 500",
                "regularMarketPrice":{"raw":6000.0,"fmt":"6,000.00"},"regularMarketChange":{"raw":1.0,"fmt":"1.00"},
                "regularMarketChangePercent":{"raw":0.01,"fmt":"0.01%"},
                "marketState":"REGULAR"}]}}
                """));

        when(yahooFinanceClient.getMarketTime()).thenReturn(json("""
                {"finance":{"marketTimes":[{"id":"us_market","marketTime":[{
                "id":"us_market","open":"2023-11-14T09:30:00-05:00","close":"2023-11-14T16:00:00-05:00",
                "time":"2023-11-14T12:00:00-05:00","timezone":[{"short":"EST","long":"Eastern Standard Time"}]
                }]}]}}
                """));

        when(yahooFinanceClient.getTrending(anyString())).thenReturn(json("""
                {"finance":{"result":[{"quotes":[{"symbol":"AAPL"}]}]}}
                """));

        when(yahooFinanceClient.screener(anyMap())).thenReturn(json("""
                {"finance":{"result":[{"total":1,"quotes":[{"symbol":"AAPL","shortName":"Apple Inc.",
                "regularMarketPrice":150.0,"regularMarketChangePercent":1.0,"marketCap":2500000000000,
                "fullExchangeName":"NMS"}]}]}}
                """));
    }

    private Mono<JsonNode> json(String raw) {
        try {
            return Mono.just(objectMapper.readTree(raw));
        } catch (Exception e) {
            return Mono.error(e);
        }
    }

    @Test
    void chart_returnsOkWithParsedCandles() {
        webTestClient.get().uri("/api/market/chart/AAPL?range=1mo&interval=1d")
                .exchange().expectStatus().isOk()
                .expectBody().jsonPath("$.symbol").isEqualTo("AAPL")
                .jsonPath("$.candles.length()").isEqualTo(1);
    }

    @Test
    void quote_returnsOk() {
        webTestClient.get().uri("/api/market/quote/AAPL")
                .exchange().expectStatus().isOk()
                .expectBody().jsonPath("$.symbol").isEqualTo("AAPL");
    }

    @Test
    void quotes_returnsOk() {
        webTestClient.get().uri("/api/market/quotes?symbols=AAPL,MSFT")
                .exchange().expectStatus().isOk()
                .expectBody().jsonPath("$[0].symbol").isEqualTo("AAPL");
    }

    @Test
    void search_returnsOk() {
        webTestClient.get().uri("/api/market/search?q=apple")
                .exchange().expectStatus().isOk()
                .expectBody().jsonPath("$.items[0].symbol").isEqualTo("AAPL");
    }

    @Test
    void assetNews_returnsNormalizedHeadlines() {
        webTestClient.get().uri("/api/news?symbol=AAPL&limit=3")
                .exchange().expectStatus().isOk()
                .expectBody().jsonPath("$.scope").isEqualTo("ASSET")
                .jsonPath("$.headlines[0].title").isEqualTo("Apple market update")
                .jsonPath("$.headlines[0].url").isEqualTo("https://example.com/apple");
    }

    @Test
    void newsRequiresExactlyOneScope() {
        webTestClient.get().uri("/api/news?symbol=AAPL&region=US")
                .exchange().expectStatus().isBadRequest();
    }

    @Test
    void marketSummary_returnsOk() {
        webTestClient.get().uri("/api/market/summary")
                .exchange().expectStatus().isOk()
                .expectBody().jsonPath("$.indices[0].symbol").isEqualTo("^GSPC")
                .jsonPath("$.indices[0].regularMarketPrice").isEqualTo(6000.0)
                .jsonPath("$.indices[0].changePercent").isEqualTo(0.01);
    }

    @Test
    void marketTime_returnsOk() {
        webTestClient.get().uri("/api/market/time")
                .exchange().expectStatus().isOk()
                .expectBody()
                .jsonPath("$.exchange").isEqualTo("US Market")
                .jsonPath("$.marketState").isEqualTo("REGULAR")
                .jsonPath("$.serverTimeEpoch").isEqualTo(1699981200)
                .jsonPath("$.timezone").isEqualTo("Eastern Standard Time");
    }

    @Test
    void trending_returnsOk() {
        webTestClient.get().uri("/api/market/trending?region=US")
                .exchange().expectStatus().isOk()
                .expectBody().jsonPath("$.symbols[0].symbol").isEqualTo("AAPL")
                .jsonPath("$.symbols[0].shortName").isEqualTo("Apple Inc.")
                .jsonPath("$.symbols[0].regularMarketPrice").isEqualTo(150.0)
                .jsonPath("$.symbols[0].changePercent").isEqualTo(0.67);
    }

    @Test
    void streamingStatus_returnsOk() {
        webTestClient.get().uri("/api/market/streaming/status")
                .exchange().expectStatus().isOk()
                .expectBody().jsonPath("$.status").isEqualTo("AVAILABLE_WITH_LIMITATIONS");
    }

    @Test
    void companySummary_returnsOk() {
        webTestClient.get().uri("/api/company/AAPL/summary")
                .exchange().expectStatus().isOk()
                .expectBody().jsonPath("$.symbol").isEqualTo("AAPL");
    }

    @Test
    void companyFinancials_returnsOk() {
        webTestClient.get().uri("/api/company/AAPL/financials?period=annual")
                .exchange().expectStatus().isOk()
                .expectBody().jsonPath("$.totalRevenue.length()").isEqualTo(1)
                .jsonPath("$.totalRevenue[0].value").isEqualTo(383285000000L)
                .jsonPath("$.ebitda[0].value").isEqualTo(125820000000L)
                .jsonPath("$.freeCashFlow[0].currency").isEqualTo("USD");
    }

    @Test
    void companyOptions_returnsOk() {
        webTestClient.get().uri("/api/company/AAPL/options")
                .exchange().expectStatus().isOk()
                .expectBody().jsonPath("$.symbol").isEqualTo("AAPL");
    }

    @Test
    void companyProfile_returnsOk() {
        webTestClient.get().uri("/api/company/AAPL/profile")
                .exchange().expectStatus().isOk()
                .expectBody().jsonPath("$.sector").isEqualTo("Technology");
    }

    @Test
    void companyHolders_returnsOk() {
        webTestClient.get().uri("/api/company/AAPL/holders")
                .exchange().expectStatus().isOk()
                .expectBody().jsonPath("$.topInstitutionalHolders[0].organization").isEqualTo("Vanguard");
    }

    @Test
    void companySustainability_returnsOk() {
        webTestClient.get().uri("/api/company/AAPL/sustainability")
                .exchange().expectStatus().isOk()
                .expectBody().jsonPath("$.totalEsg").isEqualTo(18.0);
    }

    @Test
    void screener_returnsOk() {
        webTestClient.post().uri("/api/market/screener")
                .bodyValue(Map.of("region", "US", "quoteType", "EQUITY", "criteria", List.of()))
                .exchange().expectStatus().isOk()
                .expectBody().jsonPath("$.items[0].symbol").isEqualTo("AAPL");
    }

    @Test
    void systemHealth_returnsUp() {
        webTestClient.get().uri("/api/system/health")
                .exchange().expectStatus().isOk()
                .expectBody().jsonPath("$.status").isEqualTo("UP");
    }

    @Test
    void endpointStatuses_returnsOk() {
        webTestClient.get().uri("/api/market/endpoints/status")
                .exchange().expectStatus().isOk();
    }

    @Test
    void corsPreflight_allowsConfiguredDevelopmentOrigin() {
        webTestClient.options().uri("/api/market/quote/AAPL")
                .header(HttpHeaders.ORIGIN, "http://localhost:4200")
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET")
                .exchange().expectStatus().isOk()
                .expectHeader().valueEquals(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, "http://localhost:4200");
    }

    @Test
    void invalidSymbol_returns400WithApiErrorShape() {
        webTestClient.get().uri("/api/market/quote/$$$")
                .exchange().expectStatus().isBadRequest()
                .expectBody()
                .jsonPath("$.code").isEqualTo("VALIDATION_ERROR")
                .jsonPath("$.requestId").exists();
    }

    @Test
    void screenerWithDisallowedField_returns400() {
        webTestClient.post().uri("/api/market/screener")
                .bodyValue(Map.of("region", "US", "quoteType", "EQUITY",
                        "criteria", List.of(Map.of("field", "notAllowed", "operator", "GT", "value", "1"))))
                .exchange().expectStatus().isBadRequest();
    }
}
