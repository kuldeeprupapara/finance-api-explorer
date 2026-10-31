package com.example.finance.exception;

import com.example.finance.dto.ApiError;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.bind.support.WebExchangeBindException;
import org.springframework.web.server.ServerWebInputException;
import reactor.core.publisher.Mono;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(ApiException.class)
    public Mono<ResponseEntity<ApiError>> handleApiException(ApiException ex) {
        String requestId = UUID.randomUUID().toString();
        log.warn("[{}] {} - {}", requestId, ex.getCode(), ex.getMessage());

        ResponseEntity.BodyBuilder builder = ResponseEntity.status(ex.getStatus());
        Object retryAfter = ex.getDetails().get("retryAfterSeconds");
        if (retryAfter instanceof Long seconds) {
            builder.header(HttpHeaders.RETRY_AFTER, String.valueOf(seconds));
        }

        ApiError body = new ApiError(Instant.now(), ex.getStatus().value(), ex.getCode(),
                ex.getMessage(), requestId, ex.getDetails());
        return Mono.just(builder.body(body));
    }

    @ExceptionHandler({WebExchangeBindException.class, ServerWebInputException.class})
    public Mono<ResponseEntity<ApiError>> handleValidation(Exception ex) {
        String requestId = UUID.randomUUID().toString();
        Map<String, Object> details = new LinkedHashMap<>();
        if (ex instanceof WebExchangeBindException bindEx) {
            bindEx.getFieldErrors().forEach(fe -> details.put(fe.getField(), fe.getDefaultMessage()));
        }
        log.warn("[{}] VALIDATION_ERROR - {}", requestId, ex.getMessage());
        ApiError body = new ApiError(Instant.now(), HttpStatus.BAD_REQUEST.value(), "VALIDATION_ERROR",
                "Request validation failed", requestId, details);
        return Mono.just(ResponseEntity.badRequest().body(body));
    }

    @ExceptionHandler(Exception.class)
    public Mono<ResponseEntity<ApiError>> handleUnexpected(Exception ex) {
        String requestId = UUID.randomUUID().toString();
        log.error("[{}] INTERNAL_ERROR", requestId, ex);
        ApiError body = new ApiError(Instant.now(), HttpStatus.INTERNAL_SERVER_ERROR.value(), "INTERNAL_ERROR",
                "An unexpected error occurred", requestId, Map.of());
        return Mono.just(ResponseEntity.internalServerError().body(body));
    }
}
