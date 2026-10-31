package com.example.finance.dto.company;

import com.example.finance.dto.ResponseMetadata;

import java.util.List;
import java.util.Map;

public record FinancialStatement(
        String symbol,
        String period,
        List<FinancialPeriodValue> totalRevenue,
        List<FinancialPeriodValue> netIncome,
        List<FinancialPeriodValue> operatingIncome,
        List<FinancialPeriodValue> ebitda,
        List<FinancialPeriodValue> freeCashFlow,
        Map<String, Object> additionalMetrics,
        ResponseMetadata metadata
) {

    public record FinancialPeriodValue(String fiscalPeriod, Long asOfEpoch, Double value, String currency) {
    }
}
