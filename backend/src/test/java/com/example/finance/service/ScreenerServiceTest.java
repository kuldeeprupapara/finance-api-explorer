package com.example.finance.service;

import com.example.finance.client.YahooFinanceClient;
import com.example.finance.dto.screener.ScreenerRequest;
import com.example.finance.mapper.ScreenerMapper;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyMap;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ScreenerServiceTest {
    @Test
    void translatesPublicFieldsToYahooScreenerFieldsAndUsesNumericValues() throws Exception {
        YahooFinanceClient client = mock(YahooFinanceClient.class);
        var response = new ObjectMapper().readTree("{\"finance\":{\"result\":[{\"total\":0,\"quotes\":[]}]}}");
        when(client.screener(anyMap())).thenReturn(Mono.just(response));
        var service = new ScreenerService(client, new ScreenerMapper());

        var request = new ScreenerRequest("US", "EQUITY", List.of(
                new ScreenerRequest.ScreenerCriterion("regularMarketChangePercent", "GT", "2.5"),
                new ScreenerRequest.ScreenerCriterion("marketCap", "BTWN", "1000000000,10000000000")), 25, 0);

        StepVerifier.create(service.screen(request)).expectNextCount(1).verifyComplete();

        ArgumentCaptor<Map<String, Object>> payloadCaptor = ArgumentCaptor.forClass(Map.class);
        org.mockito.Mockito.verify(client).screener(payloadCaptor.capture());
        Map<String, Object> payload = payloadCaptor.getValue();
        assertThat(payload).containsEntry("sortField", "intradaymarketcap").containsEntry("userIdType", "guid");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> operands = (List<Map<String, Object>>) ((Map<String, Object>) payload.get("query")).get("operands");
        assertThat(operands).extracting(item -> item.get("operands"))
                .contains(List.of("region", "us"), List.of("percentchange", 2.5d),
                        List.of("intradaymarketcap", 1_000_000_000d, 10_000_000_000d));
    }
}
