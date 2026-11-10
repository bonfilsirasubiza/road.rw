package com.roadnet.currency.controller;

import com.roadnet.currency.model.CurrencyRate;
import com.roadnet.currency.service.CurrencyRateService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/currency")
public class CurrencyController {

    private final CurrencyRateService currencyRateService;

    public CurrencyController(CurrencyRateService currencyRateService) {
        this.currencyRateService = currencyRateService;
    }

    @GetMapping("/rates")
    public List<Map<String, Object>> rates() {
        return currencyRateService.listRates().stream().map(CurrencyController::row).toList();
    }

    /** Converts an amount in {@code currency} minor units into RWF for display. */
    @GetMapping("/quote")
    public Map<String, Object> quote(@RequestParam String currency,
                                     @RequestParam long amountMinor) {
        CurrencyRateService.RateSnapshot snap = currencyRateService.snapshot(currency);
        long base = currencyRateService.toBaseMinor(currency, amountMinor);
        return Map.of(
                "currency", snap.currency(),
                "amountMinor", amountMinor,
                "rate", snap.rate(),
                "baseCurrency", CurrencyRateService.BASE_CURRENCY,
                "baseAmountMinor", base);
    }

    /** Prices a base (RWF) amount in {@code currency} for the checkout currency step. */
    @GetMapping("/convert")
    public Map<String, Object> convert(@RequestParam String currency,
                                       @RequestParam long baseAmountMinor) {
        CurrencyRateService.Quote quote = currencyRateService.quoteForBase(baseAmountMinor, currency);
        return Map.of(
                "currency", quote.currency(),
                "baseCurrency", quote.baseCurrency(),
                "amountMinor", quote.amountMinor(),
                "baseAmountMinor", quote.baseAmountMinor(),
                "rate", quote.rate(),
                "fetchedAt", quote.fetchedAt() == null ? "" : quote.fetchedAt().toString());
    }

    private static Map<String, Object> row(CurrencyRate rate) {        return Map.of(
                "currency", rate.getQuoteCurrency(),
                "baseCurrency", rate.getBaseCurrency(),
                "rate", rate.getRate() == null ? BigDecimal.ONE : rate.getRate(),
                "source", rate.getSource(),
                "fetchedAt", rate.getFetchedAt() == null ? "" : rate.getFetchedAt().toString());
    }
}
