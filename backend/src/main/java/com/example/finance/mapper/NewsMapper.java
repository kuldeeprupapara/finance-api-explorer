package com.example.finance.mapper;

import com.example.finance.dto.ResponseMetadata;
import com.example.finance.dto.market.NewsFeed;
import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.util.*;

@Component
public class NewsMapper {
    public NewsFeed map(JsonNode root, String scope, String subject) {
        Map<String, NewsFeed.NewsHeadline> unique = new LinkedHashMap<>();
        JsonNode news = JsonPaths.at(root, "news");
        if (news != null && news.isArray()) for (JsonNode item : news) {
            String title = JsonPaths.text(item, "title");
            String publisher = JsonPaths.text(item, "publisher");
            String url = firstPresent(item, "link", "clickThroughUrl", "url");
            Long published = JsonPaths.longVal(item, "providerPublishTime");
            if (blank(title) || blank(publisher) || !isSafeExternalUrl(url) || published == null) continue;
            String id = Optional.ofNullable(JsonPaths.text(item, "uuid")).filter(value -> !value.isBlank()).orElse(url);
            String image = JsonPaths.text(item, "thumbnail", "resolutions", "original", "url");
            List<String> related = new ArrayList<>();
            JsonNode tickers = JsonPaths.at(item, "relatedTickers");
            if (tickers != null && tickers.isArray()) tickers.forEach(ticker -> { if (ticker.isTextual()) related.add(ticker.asText()); });
            unique.putIfAbsent(id, new NewsFeed.NewsHeadline(id, title, publisher, published, url,
                    isSafeExternalUrl(image) ? image : null, List.copyOf(related)));
        }
        List<NewsFeed.NewsHeadline> headlines = unique.values().stream()
                .sorted(Comparator.comparing(NewsFeed.NewsHeadline::publishedAtEpoch).reversed()).toList();
        return new NewsFeed(scope, subject, headlines, ResponseMetadata.live());
    }

    private static String firstPresent(JsonNode node, String... keys) {
        for (String key : keys) {
            String value = JsonPaths.text(node, key);
            if (!blank(value)) return value;
        }
        return null;
    }
    private static boolean blank(String value) { return value == null || value.isBlank(); }
    private static boolean isSafeExternalUrl(String value) {
        if (blank(value)) return false;
        try { String scheme = URI.create(value).getScheme(); return "https".equalsIgnoreCase(scheme) || "http".equalsIgnoreCase(scheme); }
        catch (IllegalArgumentException ignored) { return false; }
    }
}
