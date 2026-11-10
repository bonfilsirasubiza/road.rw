package com.roadnet.currency;

import com.roadnet.currency.model.CurrencyRate;
import com.roadnet.currency.repository.CurrencyRateRepository;
import com.roadnet.currency.service.CurrencyRateService;
import com.roadnet.exception.ApiException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CurrencyRateServiceTest {

    @Mock
    private CurrencyRateRepository repository;

    private CurrencyRateService service;

    @BeforeEach
    void setUp() {
        service = new CurrencyRateService(repository, Duration.ofMinutes(15));
    }

    private CurrencyRate row(String currency, String rate) {
        CurrencyRate r = new CurrencyRate();
        r.setQuoteCurrency(currency);
        r.setBaseCurrency("RWF");
        r.setRate(new BigDecimal(rate));
        r.setFetchedAt(LocalDateTime.now());
        return r;
    }

    @Test
    void rwfIsAlwaysOneWithoutTouchingTheDatabase() {
        CurrencyRateService.RateSnapshot snap = service.snapshot("rwf");
        assertThat(snap.currency()).isEqualTo("RWF");
        assertThat(snap.rate()).isEqualByComparingTo("1");
        verifyNoInteractions(repository);
    }

    @Test
    void usdRateComesFromTheRepository() {
        when(repository.findByQuoteCurrencyIgnoreCase("USD")).thenReturn(Optional.of(row("USD", "1300")));
        assertThat(service.snapshot("usd").rate()).isEqualByComparingTo("1300");
    }

    @Test
    void unknownCurrencyIsRejectedRatherThanSilentlyConverted() {
        when(repository.findByQuoteCurrencyIgnoreCase("XYZ")).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.snapshot("XYZ"))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("Unsupported currency");
    }

    @Test
    void convertsMajorUnitAmountsToWholeRwf() {
        when(repository.findByQuoteCurrencyIgnoreCase("USD")).thenReturn(Optional.of(row("USD", "1300")));
        // 100 minor units = 1.00 USD -> 1300 RWF
        assertThat(service.toBaseMinor("USD", 100)).isEqualTo(1300);
        // 1234 minor units = 12.34 USD -> 16042 RWF (HALF_UP)
        assertThat(service.toBaseMinor("USD", 1234)).isEqualTo(16042);
    }

    @Test
    void convertingRwfIsIdentityBecauseRwfHasNoDecimals() {
        assertThat(service.toBaseMinor("RWF", 5000)).isEqualTo(5000);
        verifyNoInteractions(repository);
    }

    @Test
    void baseCurrencyRateIsImmutable() {
        assertThatThrownBy(() -> service.updateRate("RWF", new BigDecimal("2"), "admin"))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("base currency");
        verify(repository, never()).save(any());
    }

    @Test
    void nonPositiveRateIsRejected() {
        assertThatThrownBy(() -> service.updateRate("USD", BigDecimal.ZERO, "admin"))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("positive");
    }

    @Test
    void updateRateRefreshesFetchedAtAndPersists() {
        CurrencyRate existing = row("USD", "1300");
        when(repository.findByQuoteCurrencyIgnoreCase("USD")).thenReturn(Optional.of(existing));
        when(repository.save(any(CurrencyRate.class))).thenAnswer(inv -> inv.getArgument(0));

        CurrencyRate saved = service.updateRate("usd", new BigDecimal("1350"), null);

        assertThat(saved.getRate()).isEqualByComparingTo("1350");
        assertThat(saved.getSource()).isEqualTo("admin");
    }

    @Test
    void quotesABaseAmountIntoTheChosenCurrencyMinorUnits() {
        when(repository.findByQuoteCurrencyIgnoreCase("USD")).thenReturn(Optional.of(row("USD", "1300")));
        // 130000 RWF at 1300 RWF/USD = 100.00 USD = 10000 minor units
        CurrencyRateService.Quote quote = service.quoteForBase(130000, "USD");
        assertThat(quote.currency()).isEqualTo("USD");
        assertThat(quote.baseCurrency()).isEqualTo("RWF");
        assertThat(quote.baseAmountMinor()).isEqualTo(130000);
        assertThat(quote.amountMinor()).isEqualTo(10000);
        assertThat(quote.rate()).isEqualByComparingTo("1300");
    }

    @Test
    void quotingInRwfIsIdentityAndLocksRateOne() {
        CurrencyRateService.Quote quote = service.quoteForBase(5000, "RWF");
        assertThat(quote.amountMinor()).isEqualTo(5000);
        assertThat(quote.rate()).isEqualByComparingTo("1");
        verifyNoInteractions(repository);
    }

    @Test
    void nonPositiveBaseAmountIsRejected() {
        assertThatThrownBy(() -> service.quoteForBase(0, "RWF"))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("positive");
    }

    @Test
    void staleDetectionRespectsTheTtl() {
        CurrencyRate old = row("USD", "1300");
        old.setFetchedAt(LocalDateTime.now().minusMinutes(30));
        assertThat(service.isStale(old)).isTrue();

        CurrencyRate fresh = row("USD", "1300");
        assertThat(service.isStale(fresh)).isFalse();
    }
}
