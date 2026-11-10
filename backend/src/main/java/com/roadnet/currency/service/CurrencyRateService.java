package com.roadnet.currency.service;

import com.roadnet.currency.model.CurrencyRate;
import com.roadnet.currency.repository.CurrencyRateRepository;
import com.roadnet.exception.ApiException;
import com.roadnet.payment.service.PaymentGatewayService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Resolves RWF conversion rates and converts amounts. The base currency is RWF
 * (integer minor units, 0 decimals). A rate is "locked" for a receipt by
 * snapshotting it at issue time, so an issued document is immutable even if the
 * underlying rate later changes.
 */
@Service
public class CurrencyRateService {

    public static final String BASE_CURRENCY = "RWF";

    private final CurrencyRateRepository repository;
    private final Duration quoteTtl;

    public CurrencyRateService(CurrencyRateRepository repository,
                               @Value("${roadnet.currency.rate-ttl:PT15M}") Duration quoteTtl) {
        this.repository = repository;
        this.quoteTtl = quoteTtl;
    }

    /** Immutable rate used for one conversion/receipt. */
    public record RateSnapshot(String currency, BigDecimal rate, LocalDateTime fetchedAt) {
    }

    @Transactional(readOnly = true)
    public List<CurrencyRate> listRates() {
        return repository.findAll();
    }

    @Transactional(readOnly = true)
    public boolean isStale(CurrencyRate rate) {
        return rate.getFetchedAt() == null
                || rate.getFetchedAt().isBefore(LocalDateTime.now().minus(quoteTtl));
    }

    /**
     * Returns the conversion rate for {@code currency}, treating RWF and any
     * unknown currency defensively. Unknown currencies never silently convert:
     * they are rejected so a wrong price can never be charged.
     */
    @Transactional(readOnly = true)
    public RateSnapshot snapshot(String currency) {
        String code = normalize(currency);
        if (BASE_CURRENCY.equals(code)) {
            return new RateSnapshot(code, BigDecimal.ONE, LocalDateTime.now());
        }
        CurrencyRate rate = repository.findByQuoteCurrencyIgnoreCase(code)
                .orElseThrow(() -> new ApiException("Unsupported currency: " + currency, HttpStatus.BAD_REQUEST));
        return new RateSnapshot(code, rate.getRate(), rate.getFetchedAt());
    }

    /**
     * Converts an amount held in {@code currency} minor units to RWF integer
     * units (RWF has 0 decimals). Rounding is HALF_UP so the platform never
     * under-charges.
     */
    public long toBaseMinor(String currency, long amountMinor) {
        RateSnapshot snap = snapshot(currency);
        int digits = PaymentGatewayService.fractionDigits(currency);
        BigDecimal major = BigDecimal.valueOf(amountMinor, digits);
        BigDecimal base = major.multiply(snap.rate()).setScale(0, RoundingMode.HALF_UP);
        return base.longValueExact();
    }

    /**
     * Prices a charge: converts a base (RWF) integer amount into {@code currency}
     * minor units and snapshots the rate. The returned {@link Quote} is what a
     * payment intent locks so the customer is charged a fixed amount even if the
     * published rate later moves. Rounding is HALF_UP so the customer is never
     * under-charged.
     */
    @Transactional(readOnly = true)
    public Quote quoteForBase(long baseAmountMinor, String currency) {
        String code = normalize(currency);
        if (baseAmountMinor <= 0) {
            throw new ApiException("Base amount must be positive", HttpStatus.BAD_REQUEST);
        }
        RateSnapshot snap = snapshot(code);
        long amountMinor;
        if (BASE_CURRENCY.equals(code) || snap.rate().compareTo(BigDecimal.ONE) == 0) {
            amountMinor = baseAmountMinor;
        } else {
            int digits = PaymentGatewayService.fractionDigits(code);
            amountMinor = BigDecimal.valueOf(baseAmountMinor)
                    .multiply(BigDecimal.TEN.pow(digits))
                    .divide(snap.rate(), 0, RoundingMode.HALF_UP)
                    .longValueExact();
        }
        return new Quote(code, BASE_CURRENCY, baseAmountMinor, amountMinor, snap.rate(), snap.fetchedAt());
    }

    /** A locked, server-computed price. Persisted on the intent so it cannot drift. */
    public record Quote(String currency, String baseCurrency, long baseAmountMinor,
                        long amountMinor, BigDecimal rate, LocalDateTime fetchedAt) {
    }

    /** Admin/system update of a rate. Re-stamps {@code fetchedAt}. */
    @Transactional
    public CurrencyRate updateRate(String currency, BigDecimal rate, String source) {
        String code = normalize(currency);
        if (BASE_CURRENCY.equals(code)) {
            throw new ApiException("The base currency rate is fixed at 1", HttpStatus.BAD_REQUEST);
        }
        if (rate == null || rate.signum() <= 0) {
            throw new ApiException("Rate must be positive", HttpStatus.BAD_REQUEST);
        }
        CurrencyRate row = repository.findByQuoteCurrencyIgnoreCase(code).orElseGet(() -> {
            CurrencyRate created = new CurrencyRate();
            created.setQuoteCurrency(code);
            return created;
        });
        row.setRate(rate);
        row.setSource(source == null || source.isBlank() ? "admin" : source);
        row.setFetchedAt(LocalDateTime.now());
        return repository.save(row);
    }

    private String normalize(String currency) {
        if (currency == null || currency.isBlank()) {
            throw new ApiException("Currency is required", HttpStatus.BAD_REQUEST);
        }
        return currency.trim().toUpperCase();
    }
}
