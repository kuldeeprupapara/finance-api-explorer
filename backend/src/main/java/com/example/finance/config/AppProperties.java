package com.example.finance.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import java.util.List;

@ConfigurationProperties(prefix = "app")
@Validated
public record AppProperties(Cors cors) {

    public record Cors(@Valid @NotEmpty List<@NotEmpty String> allowedOrigins) {
    }
}
