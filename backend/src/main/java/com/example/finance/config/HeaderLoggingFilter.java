package com.example.finance.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.WebFilter;
import org.springframework.web.server.WebFilterChain;
import reactor.core.publisher.Mono;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Set;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
public class HeaderLoggingFilter implements WebFilter {

    private static final Logger log =
            LoggerFactory.getLogger(HeaderLoggingFilter.class);

    private static final Set<String> SENSITIVE_HEADERS = Set.of(
            HttpHeaders.AUTHORIZATION.toLowerCase(),
            HttpHeaders.PROXY_AUTHORIZATION.toLowerCase(),
            HttpHeaders.COOKIE.toLowerCase(),
            HttpHeaders.SET_COOKIE.toLowerCase(),
            "x-api-key",
            "api-key",
            "x-auth-token",
            "x-access-token",
            "x-refresh-token"
    );

    private static final int MAX_VALUE_LENGTH = 100;

    @Override
    public Mono<Void> filter(
            ServerWebExchange exchange,
            WebFilterChain chain) {

        HttpHeaders headers = exchange.getRequest().getHeaders();

        String requestId = exchange.getRequest()
                .getId();

        String method = exchange.getRequest()
                .getMethod()
                .name();

        String path = exchange.getRequest()
                .getURI()
                .getRawPath();

        long estimatedHeaderBytes = estimateHeaderBytes(headers);

        log.info(
                "Incoming request: id={}, method={}, path={}, "
                        + "headerCount={}, estimatedHeaderBytes={}",
                requestId,
                method,
                path,
                headers.size(),
                estimatedHeaderBytes
        );

        if (log.isDebugEnabled()) {
            headers.forEach((name, values) ->
                    logHeaderValues(name, values));
        }

        return chain.filter(exchange)
                .doOnSuccess(ignored ->
                        log.debug(
                                "Request completed: id={}, status={}",
                                requestId,
                                exchange.getResponse().getStatusCode()
                        ))
                .doOnError(error ->
                        log.warn(
                                "Request failed: id={}, method={}, path={}, "
                                        + "errorType={}",
                                requestId,
                                method,
                                path,
                                error.getClass().getSimpleName()
                        ));
    }

    private void logHeaderValues(
            String name,
            List<String> values) {

        boolean sensitive = SENSITIVE_HEADERS.contains(
                name.toLowerCase()
        );

        for (String value : values) {
            String displayValue;

            if (sensitive) {
                displayValue = "[REDACTED]";
            } else {
                displayValue = truncate(value);
            }

            log.debug(
                    "Request header: name={}, value={}",
                    name,
                    displayValue
            );
        }
    }

    private long estimateHeaderBytes(HttpHeaders headers) {
    long total = 0;

    for (String name : headers.keySet()) {
        List<String> values = headers.get(name);

        if (values == null) {
            continue;
        }

        for (String value : values) {
            total += name.getBytes(StandardCharsets.UTF_8).length;
            total += value.getBytes(StandardCharsets.UTF_8).length;
            total += 4; // ": " and CRLF
        }
    }

    return total + 2; // Final CRLF
}

    private String truncate(String value) {
        if (value == null || value.length() <= MAX_VALUE_LENGTH) {
            return value;
        }

        return value.substring(0, MAX_VALUE_LENGTH)
                + "...[TRUNCATED]";
    }
}
