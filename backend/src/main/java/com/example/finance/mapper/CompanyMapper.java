package com.example.finance.mapper;

import com.example.finance.dto.ResponseMetadata;
import com.example.finance.dto.company.*;
import com.example.finance.exception.SymbolNotFoundException;
import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Component
public class CompanyMapper {

    private JsonNode firstResult(JsonNode root, String symbol) {
        JsonNode result = JsonPaths.at(root, "quoteSummary", "result");
        if (result == null || !result.isArray() || result.isEmpty()) {
            throw new SymbolNotFoundException(symbol);
        }
        return result.get(0);
    }

    public CompanySummary mapSummary(JsonNode root, String symbol) {
        JsonNode result = firstResult(root, symbol);
        JsonNode price = result.path("price");
        JsonNode summaryDetail = result.path("summaryDetail");
        return new CompanySummary(
                symbol,
                JsonPaths.text(price, "shortName"),
                JsonPaths.text(price, "longName"),
                JsonPaths.text(price, "currency"),
                JsonPaths.text(price, "exchangeName"),
                JsonPaths.raw(price, "regularMarketPrice"),
                JsonPaths.raw(price, "regularMarketPreviousClose"),
                JsonPaths.raw(summaryDetail, "marketCap"),
                JsonPaths.raw(summaryDetail, "trailingPE"),
                JsonPaths.raw(summaryDetail, "forwardPE"),
                JsonPaths.raw(summaryDetail, "dividendYield"),
                JsonPaths.raw(summaryDetail, "fiftyTwoWeekHigh"),
                JsonPaths.raw(summaryDetail, "fiftyTwoWeekLow"),
                JsonPaths.rawLong(summaryDetail, "averageVolume"),
                ResponseMetadata.live()
        );
    }

    public CompanyProfile mapProfile(JsonNode root, String symbol) {
        JsonNode result = firstResult(root, symbol);
        JsonNode profile = result.path("assetProfile");
        return new CompanyProfile(
                symbol,
                JsonPaths.text(result, "price", "longName"),
                JsonPaths.text(profile, "sector"),
                JsonPaths.text(profile, "industry"),
                JsonPaths.text(profile, "website"),
                JsonPaths.text(profile, "address1"),
                JsonPaths.text(profile, "city"),
                JsonPaths.text(profile, "country"),
                JsonPaths.intVal(profile, "fullTimeEmployees"),
                JsonPaths.text(profile, "longBusinessSummary"),
                ResponseMetadata.live()
        );
    }

    public FinancialStatement mapFinancials(JsonNode root, String symbol, String period) {
        JsonNode result = firstResult(root, symbol);
        String historyKey = "annual".equalsIgnoreCase(period) ? "incomeStatementHistory" : "incomeStatementHistoryQuarterly";
        JsonNode history = result.path(historyKey).path("incomeStatementHistory");

        List<FinancialStatement.FinancialPeriodValue> revenue = new ArrayList<>();
        List<FinancialStatement.FinancialPeriodValue> netIncome = new ArrayList<>();
        List<FinancialStatement.FinancialPeriodValue> operatingIncome = new ArrayList<>();
        if (history.isArray()) {
            for (JsonNode period1 : history) {
                Long asOf = JsonPaths.rawLong(period1, "endDate");
                String fiscal = asOf == null ? null : String.valueOf(asOf);
                addIfPresent(revenue, period1, "totalRevenue", fiscal, asOf);
                addIfPresent(netIncome, period1, "netIncome", fiscal, asOf);
                addIfPresent(operatingIncome, period1, "operatingIncome", fiscal, asOf);
            }
        }

        Map<String, Object> additional = new LinkedHashMap<>();
        JsonNode financialData = result.path("financialData");
        if (!financialData.isMissingNode()) {
            putIfPresent(additional, "profitMargins", JsonPaths.raw(financialData, "profitMargins"));
            putIfPresent(additional, "returnOnEquity", JsonPaths.raw(financialData, "returnOnEquity"));
            putIfPresent(additional, "totalCash", JsonPaths.raw(financialData, "totalCash"));
            putIfPresent(additional, "totalDebt", JsonPaths.raw(financialData, "totalDebt"));
        }

        return new FinancialStatement(
                symbol,
                "annual".equalsIgnoreCase(period) ? "ANNUAL" : "QUARTERLY",
                revenue, netIncome, operatingIncome, List.of(), List.of(),
                additional,
                ResponseMetadata.live()
        );
    }

    /** Maps Yahoo's current /ws/fundamentals-timeseries response contract. */
    public FinancialStatement mapFinancialTimeseries(JsonNode root, String symbol, String period) {
        String prefix = "quarterly".equalsIgnoreCase(period) ? "quarterly" : "annual";
        List<FinancialStatement.FinancialPeriodValue> revenue = new ArrayList<>();
        List<FinancialStatement.FinancialPeriodValue> netIncome = new ArrayList<>();
        List<FinancialStatement.FinancialPeriodValue> operatingIncome = new ArrayList<>();
        List<FinancialStatement.FinancialPeriodValue> ebitda = new ArrayList<>();
        List<FinancialStatement.FinancialPeriodValue> freeCashFlow = new ArrayList<>();

        JsonNode results = JsonPaths.at(root, "timeseries", "result");
        if (results != null && results.isArray()) {
            for (JsonNode result : results) {
                addTimeseriesValues(revenue, result, prefix + "TotalRevenue");
                addTimeseriesValues(netIncome, result, prefix + "NetIncome");
                addTimeseriesValues(operatingIncome, result, prefix + "OperatingIncome");
                addTimeseriesValues(ebitda, result, prefix + "EBITDA");
                addTimeseriesValues(freeCashFlow, result, prefix + "FreeCashFlow");
            }
        }
        sortByDate(revenue);
        sortByDate(netIncome);
        sortByDate(operatingIncome);
        sortByDate(ebitda);
        sortByDate(freeCashFlow);
        return new FinancialStatement(
                symbol,
                "quarterly".equalsIgnoreCase(period) ? "QUARTERLY" : "ANNUAL",
                revenue, netIncome, operatingIncome, ebitda, freeCashFlow,
                Map.of(),
                ResponseMetadata.live()
        );
    }

    public HolderInfo mapHolders(JsonNode root, String symbol) {
        JsonNode result = firstResult(root, symbol);
        JsonNode breakdown = result.path("majorHoldersBreakdown");
        List<HolderInfo.MajorHolder> institutions = toHolderList(result.path("institutionOwnership").path("ownershipList"));
        List<HolderInfo.MajorHolder> funds = toHolderList(result.path("fundOwnership").path("ownershipList"));
        return new HolderInfo(
                symbol,
                JsonPaths.raw(breakdown, "insidersPercentHeld"),
                JsonPaths.raw(breakdown, "institutionsPercentHeld"),
                institutions,
                funds,
                ResponseMetadata.live()
        );
    }

    public SustainabilityScore mapSustainability(JsonNode root, String symbol) {
        JsonNode result = firstResult(root, symbol);
        JsonNode esg = result.path("esgScores");
        return new SustainabilityScore(
                symbol,
                JsonPaths.raw(esg, "totalEsg"),
                JsonPaths.raw(esg, "environmentScore"),
                JsonPaths.raw(esg, "socialScore"),
                JsonPaths.raw(esg, "governanceScore"),
                JsonPaths.text(esg, "peerGroup"),
                JsonPaths.rawLong(esg, "ratingMonth"),
                ResponseMetadata.live()
        );
    }

    private void addIfPresent(List<FinancialStatement.FinancialPeriodValue> list, JsonNode period, String field,
                               String fiscal, Long asOf) {
        Double value = JsonPaths.raw(period, field);
        if (value != null) {
            list.add(new FinancialStatement.FinancialPeriodValue(fiscal, asOf, value, null));
        }
    }

    private void addTimeseriesValues(List<FinancialStatement.FinancialPeriodValue> target, JsonNode result, String type) {
        JsonNode values = result.path(type);
        if (!values.isArray()) return;
        for (JsonNode value : values) {
            String asOfDate = JsonPaths.text(value, "asOfDate");
            Long asOfEpoch = asOfEpoch(asOfDate);
            Double reportedValue = JsonPaths.raw(value, "reportedValue");
            if (reportedValue != null) {
                target.add(new FinancialStatement.FinancialPeriodValue(
                        asOfDate, asOfEpoch, reportedValue, JsonPaths.text(value, "currencyCode")
                ));
            }
        }
    }

    private static Long asOfEpoch(String asOfDate) {
        if (asOfDate == null || asOfDate.isBlank()) return null;
        try {
            return LocalDate.parse(asOfDate).atStartOfDay().toEpochSecond(ZoneOffset.UTC);
        } catch (RuntimeException ignored) {
            return null;
        }
    }

    private static void sortByDate(List<FinancialStatement.FinancialPeriodValue> values) {
        values.sort(java.util.Comparator.comparing(
                FinancialStatement.FinancialPeriodValue::asOfEpoch,
                java.util.Comparator.nullsLast(Long::compareTo)
        ));
    }

    private void putIfPresent(Map<String, Object> map, String key, Double value) {
        if (value != null) {
            map.put(key, value);
        }
    }

    private List<HolderInfo.MajorHolder> toHolderList(JsonNode ownershipList) {
        List<HolderInfo.MajorHolder> holders = new ArrayList<>();
        if (ownershipList.isArray()) {
            for (JsonNode o : ownershipList) {
                holders.add(new HolderInfo.MajorHolder(
                        JsonPaths.text(o, "organization"),
                        JsonPaths.rawLong(o, "position"),
                        JsonPaths.raw(o, "pctHeld"),
                        JsonPaths.rawLong(o, "reportDate")
                ));
            }
        }
        return holders;
    }
}
