package com.example.finance.client.auth;

import com.example.finance.config.YahooProperties;
import com.example.finance.exception.UpstreamUnauthorizedException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.client.reactive.ReactorClientHttpConnector;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;
import reactor.netty.http.client.HttpClient;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Yahoo's quote/quoteSummary/screener endpoints require a session cookie plus a
 * matching "crumb" token. This establishes that session once and caches it,
 * since Yahoo rate-limits the consent + crumb handshake.
 */
@Component
public class YahooAuthService {

    private static final Logger log = LoggerFactory.getLogger(YahooAuthService.class);

    private final WebClient webClient;
    private final YahooProperties props;
    private volatile Mono<YahooSession> cachedSession;

    public YahooAuthService(WebClient.Builder builder, YahooProperties props, HttpClient httpClient) {
        this.props = props;
        this.webClient = builder
                .clientConnector(new ReactorClientHttpConnector(httpClient))
                .build();
    }

    public synchronized Mono<YahooSession> session() {
        if (cachedSession == null) {
            cachedSession = fetchSession()
                    .cache(Duration.ofMinutes(50))
                    .doOnError(e -> invalidate());
        }
        return cachedSession;
    }

    public synchronized void invalidate() {
        cachedSession = null;
    }

    private Mono<YahooSession> fetchSession() {
        return webClient.get()
                .uri(props.consentUrl())
                .header(HttpHeaders.USER_AGENT, props.userAgent())
                .header(HttpHeaders.ACCEPT, "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7")
                .header(HttpHeaders.ACCEPT_LANGUAGE, "en-US,en;q=0.9")
                .exchangeToMono(response -> {
                    List<String> setCookies = response.headers().header(HttpHeaders.SET_COOKIE);
                    if (setCookies.isEmpty()) {
                        log.warn("Yahoo consent response headers: {}", response.headers().asHttpHeaders());
                    }
                    String cookieHeader = setCookies.stream()
                            .map(c -> c.split(";", 2)[0])
                            .collect(Collectors.joining("; "));
                    return response.releaseBody().thenReturn(cookieHeader);
                })
                .flatMap(cookieHeader -> {
                    if (cookieHeader.isBlank()) {
                        // Fallback: If no cookies from consentUrl, try crumbUrl directly.
                        // Sometimes Yahoo doesn't require the consent step if no cookies are set,
                        // or it might just work with the session it gives on crumbUrl.
                        log.info("No session cookies from consent handshake, attempting crumb fetch without cookies.");
                    }
                    return webClient.get()
                            .uri(props.crumbUrl())
                            .headers(h -> {
                                if (!cookieHeader.isBlank()) {
                                    h.add(HttpHeaders.COOKIE, cookieHeader);
                                }
                            })
                            .header(HttpHeaders.USER_AGENT, props.userAgent())
                            .exchangeToMono(response -> {
                                List<String> setCookies = response.headers().header(HttpHeaders.SET_COOKIE);
                                String newCookieHeader = setCookies.stream()
                                        .map(c -> c.split(";", 2)[0])
                                        .collect(Collectors.joining("; "));

                                String effectiveCookie = cookieHeader.isBlank() ? newCookieHeader :
                                        (newCookieHeader.isBlank() ? cookieHeader : cookieHeader + "; " + newCookieHeader);

                                return response.bodyToMono(String.class)
                                        .map(crumb -> new YahooSession(effectiveCookie, crumb, Instant.now()));
                            });
                })
                .doOnError(e -> log.warn("Failed to establish Yahoo session: {}", e.getMessage()))
                .onErrorMap(ex -> !(ex instanceof UpstreamUnauthorizedException),
                        ex -> new UpstreamUnauthorizedException("Unable to establish Yahoo session: " + ex.getMessage()));
    }
}
