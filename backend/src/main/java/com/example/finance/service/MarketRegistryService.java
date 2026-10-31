package com.example.finance.service;

import com.example.finance.dto.market.MarketCoverage;
import com.example.finance.dto.market.MarketSession;
import org.springframework.stereotype.Service;

import java.time.*;
import java.time.temporal.TemporalAdjusters;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Stream;

/**
 * A product-level registry, separate from a provider's symbols. It makes the
 * supported universe explicit and supplies an honest local-session fallback.
 * A licensed provider calendar can replace these schedules without changing
 * the public API.
 */
@Service
public class MarketRegistryService {
    private static final List<Entry> ENTRIES = List.of(
            entry("NYSE", "New York Stock Exchange", "Americas", "US", "America/New_York", "USD", "09:30", "16:00"),
            entry("NASDAQ", "Nasdaq", "Americas", "US", "America/New_York", "USD", "09:30", "16:00"),
            entry("LSE", "London Stock Exchange", "Europe", "GB", "Europe/London", "GBP", "08:00", "16:30"),
            entry("XETRA", "Deutsche Börse Xetra", "Europe", "DE", "Europe/Berlin", "EUR", "09:00", "17:30"),
            entry("NSE", "National Stock Exchange of India", "Asia-Pacific", "IN", "Asia/Kolkata", "INR", "09:15", "15:30"),
            entry("BSE", "BSE India", "Asia-Pacific", "IN", "Asia/Kolkata", "INR", "09:15", "15:30"),
            entry("TSE", "Tokyo Stock Exchange", "Asia-Pacific", "JP", "Asia/Tokyo", "JPY", "09:00", "15:30"),
            entry("HKEX", "Hong Kong Exchanges", "Asia-Pacific", "HK", "Asia/Hong_Kong", "HKD", "09:30", "16:00"),
            entry("ASX", "Australian Securities Exchange", "Asia-Pacific", "AU", "Australia/Sydney", "AUD", "10:00", "16:00"),
            new Entry("CRYPTO", "Crypto markets", "Global", "Global", "UTC", "USD", null, null, true)
    );

    public MarketCoverage coverage() {
        return new MarketCoverage(ENTRIES.stream().map(Entry::coverage).toList(), List.of("EQUITY", "ETF", "INDEX", "CRYPTO"));
    }

    public List<MarketSession> sessions(List<String> requestedIds) {
        Map<String, Entry> byId = ENTRIES.stream().collect(java.util.stream.Collectors.toMap(e -> e.id, e -> e));
        Stream<Entry> entries = requestedIds == null || requestedIds.isEmpty()
                ? ENTRIES.stream()
                : requestedIds.stream().map(id -> byId.get(id.trim().toUpperCase(Locale.ROOT))).filter(java.util.Objects::nonNull);
        Instant now = Instant.now();
        return entries.map(entry -> entry.session(now)).toList();
    }

    private static Entry entry(String id, String name, String region, String country, String timezone, String currency, String open, String close) {
        return new Entry(id, name, region, country, timezone, currency, LocalTime.parse(open), LocalTime.parse(close), false);
    }

    private record Entry(String id, String name, String region, String country, String timezone, String currency,
                         LocalTime open, LocalTime close, boolean continuous) {
        MarketCoverage.Exchange coverage() {
            return new MarketCoverage.Exchange(id, name, region, country, timezone, currency,
                    continuous ? List.of("CRYPTO") : List.of("EQUITY", "ETF", "INDEX"));
        }

        MarketSession session(Instant now) {
            ZoneId zone = ZoneId.of(timezone);
            ZonedDateTime localNow = now.atZone(zone);
            if (continuous) return new MarketSession(id, name, region, timezone, "OPEN", now.getEpochSecond(), null, null, true);
            LocalDate date = localNow.toLocalDate();
            boolean tradingDay = !isWeekend(date);
            ZonedDateTime opens = date.atTime(open).atZone(zone);
            ZonedDateTime closes = date.atTime(close).atZone(zone);
            String state = !tradingDay ? "CLOSED" : localNow.isBefore(opens) ? "PRE_MARKET" : localNow.isBefore(closes) ? "OPEN" : "CLOSED";
            ZonedDateTime nextOpen = state.equals("OPEN") ? nextWeekday(date.plusDays(1)).atTime(open).atZone(zone) :
                    (tradingDay && localNow.isBefore(opens) ? opens : nextWeekday(date.plusDays(1)).atTime(open).atZone(zone));
            ZonedDateTime nextClose = state.equals("OPEN") ? closes : null;
            return new MarketSession(id, name, region, timezone, state, now.getEpochSecond(), nextOpen.toEpochSecond(),
                    nextClose == null ? null : nextClose.toEpochSecond(), false);
        }

        private static boolean isWeekend(LocalDate date) { return date.getDayOfWeek() == DayOfWeek.SATURDAY || date.getDayOfWeek() == DayOfWeek.SUNDAY; }
        private static LocalDate nextWeekday(LocalDate date) {
            LocalDate next = date;
            while (isWeekend(next)) next = next.plusDays(1);
            return next;
        }
    }
}
