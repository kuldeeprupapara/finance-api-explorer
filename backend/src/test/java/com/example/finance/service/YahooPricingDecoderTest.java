package com.example.finance.service;

import com.example.finance.yahoo.proto.PricingData;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import java.util.Base64;

import static org.assertj.core.api.Assertions.assertThat;

class YahooPricingDecoderTest {
    private final YahooPricingDecoder decoder = new YahooPricingDecoder(new ObjectMapper());

    @Test
    void decodesPricingEnvelopeAndProtobufPayload() throws Exception {
        String payload = Base64.getEncoder().encodeToString(PricingData.newBuilder()
                .setId("GOOGL").setPrice(173.25f).setTime(1_726_000_000L)
                .setCurrency("USD").setExchange("NMS").setChange(2.5f)
                .setChangePercent(1.46f).setDayVolume(1_000L).build().toByteArray());

        var quote = decoder.decode("{\"type\":\"pricing\",\"message\":\"" + payload + "\"}");

        assertThat(quote).isPresent();
        assertThat(quote.orElseThrow().symbol()).isEqualTo("GOOGL");
        assertThat(quote.orElseThrow().regularMarketPrice()).isEqualTo(173.25d);
        assertThat(quote.orElseThrow().regularMarketTime()).isEqualTo(1_726_000_000L);
    }

    @Test
    void ignoresInvalidFramesWithoutCrashingListener() {
        assertThat(decoder.decode("not json")).isEmpty();
        assertThat(decoder.decode("{\"type\":\"pricing\",\"message\":\"not-base64\"}")).isEmpty();
        assertThat(decoder.decode("{\"type\":\"heartbeat\",\"message\":\"AA==\"}")).isEmpty();
        assertThat(decoder.decode("{\"type\":\"pricing\"}")).isEmpty();
        assertThat(decoder.decode("{\"type\":\"pricing\",\"message\":\"Cg==\"}")).isEmpty();
    }

    @Test
    void decodesTheDocumentedYahooGoogleSample() {
        String frame = "{\"type\":\"pricing\",\"message\":\"CgVHT09HTBVcT6dDGPCxv/qraCoDTk1TMAg4AUXWuNS/SPr34RFlwPW0wLABiA7YAQT1AsD1tMD9Ata41L8=\"}";

        var quote = decoder.decode(frame);

        assertThat(quote).isPresent();
        assertThat(quote.orElseThrow().symbol()).isEqualTo("GOOGL");
    }
}
