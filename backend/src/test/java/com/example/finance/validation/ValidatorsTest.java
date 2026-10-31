package com.example.finance.validation;

import com.example.finance.dto.screener.ScreenerRequest;
import com.example.finance.exception.InvalidInputException;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ValidatorsTest {

    @Test
    void symbolValidator_acceptsAndUppercasesValidTickers() {
        assertThat(SymbolValidator.validate("aapl")).isEqualTo("AAPL");
        assertThat(SymbolValidator.validate("BRK.B")).isEqualTo("BRK.B");
        assertThat(SymbolValidator.validate("^GSPC")).isEqualTo("^GSPC");
    }

    @Test
    void symbolValidator_rejectsBlankAndMalformed() {
        assertThatThrownBy(() -> SymbolValidator.validate("")).isInstanceOf(InvalidInputException.class);
        assertThatThrownBy(() -> SymbolValidator.validate("   ")).isInstanceOf(InvalidInputException.class);
        assertThatThrownBy(() -> SymbolValidator.validate("$$$")).isInstanceOf(InvalidInputException.class);
        assertThatThrownBy(() -> SymbolValidator.validate("TOOLONGSYMBOLNAME")).isInstanceOf(InvalidInputException.class);
    }

    @Test
    void symbolValidator_listRejectsTooManySymbols() {
        assertThatThrownBy(() -> SymbolValidator.validateList("A,B,C", 2)).isInstanceOf(InvalidInputException.class);
        assertThat(SymbolValidator.validateList("a,b", 2)).containsExactly("A", "B");
    }

    @Test
    void chartParamsValidator_rejectsUnsupportedRangeOrInterval() {
        assertThatThrownBy(() -> ChartParamsValidator.validateRange("bogus")).isInstanceOf(InvalidInputException.class);
        assertThatThrownBy(() -> ChartParamsValidator.validateInterval("bogus")).isInstanceOf(InvalidInputException.class);
        assertThat(ChartParamsValidator.validateRange("1MO")).isEqualTo("1mo");
    }

    @Test
    void chartParamsValidator_rejectsIntradayIntervalOnLongRange() {
        assertThatThrownBy(() -> ChartParamsValidator.validateCombination("max", "1m"))
                .isInstanceOf(InvalidInputException.class);
        // should not throw for a sane combination
        ChartParamsValidator.validateCombination("1mo", "1d");
    }

    @Test
    void regionValidator_rejectsUnknownRegion() {
        assertThat(RegionValidator.validate("us")).isEqualTo("US");
        assertThatThrownBy(() -> RegionValidator.validate("ZZ")).isInstanceOf(InvalidInputException.class);
    }

    @Test
    void screenerValidator_rejectsUnlistedFieldOperatorOrQuoteType() {
        var badField = new ScreenerRequest("US", "EQUITY",
                List.of(new ScreenerRequest.ScreenerCriterion("notAllowedField", "GT", "1")), 25, 0);
        assertThatThrownBy(() -> ScreenerValidator.validate(badField)).isInstanceOf(InvalidInputException.class);

        var badOperator = new ScreenerRequest("US", "EQUITY",
                List.of(new ScreenerRequest.ScreenerCriterion("marketCap", "DROP TABLE", "1")), 25, 0);
        assertThatThrownBy(() -> ScreenerValidator.validate(badOperator)).isInstanceOf(InvalidInputException.class);

        var badQuoteType = new ScreenerRequest("US", "NOT_A_TYPE", List.of(), 25, 0);
        assertThatThrownBy(() -> ScreenerValidator.validate(badQuoteType)).isInstanceOf(InvalidInputException.class);
    }

    @Test
    void screenerValidator_acceptsWellFormedRequest() {
        var ok = new ScreenerRequest("US", "EQUITY",
                List.of(new ScreenerRequest.ScreenerCriterion("marketCap", "GT", "1000000")), 25, 0);
        ScreenerValidator.validate(ok); // should not throw
    }

    @Test
    void screenerValidator_requiresNumericValuesAndTwoBoundsForBetween() {
        var nonNumeric = new ScreenerRequest("US", "EQUITY",
                List.of(new ScreenerRequest.ScreenerCriterion("marketCap", "GT", "a lot")), 25, 0);
        var invalidBounds = new ScreenerRequest("US", "EQUITY",
                List.of(new ScreenerRequest.ScreenerCriterion("peRatio", "BTWN", "10")), 25, 0);

        assertThatThrownBy(() -> ScreenerValidator.validate(nonNumeric)).isInstanceOf(InvalidInputException.class);
        assertThatThrownBy(() -> ScreenerValidator.validate(invalidBounds)).isInstanceOf(InvalidInputException.class);
    }
}
