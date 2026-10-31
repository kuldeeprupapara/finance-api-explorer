package com.example.finance.dto.market;

import com.example.finance.dto.ResponseMetadata;
import java.util.List;

/** External article metadata only; content remains with the original publisher. */
public record NewsFeed(String scope, String subject, List<NewsHeadline> headlines, ResponseMetadata metadata) {
    public record NewsHeadline(
            String id, String title, String publisher, Long publishedAtEpoch,
            String url, String imageUrl, List<String> relatedSymbols
    ) { }
}
