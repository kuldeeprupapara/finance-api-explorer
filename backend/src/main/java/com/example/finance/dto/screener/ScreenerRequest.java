package com.example.finance.dto.screener;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public record ScreenerRequest(
        @NotBlank String region,
        @NotBlank String quoteType,
        @Size(max = 10) List<ScreenerCriterion> criteria,
        @Min(1) @Max(100) Integer size,
        @Min(0) Integer offset
) {
    public record ScreenerCriterion(
            @NotBlank String field,
            @NotBlank String operator,
            @NotBlank String value
    ) {
    }
}
