package com.roadnet.currency.controller;

import com.roadnet.currency.model.CurrencyRate;
import com.roadnet.currency.service.CurrencyRateService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.Map;

/** Super Admin maintenance of RWF exchange rates (Section 11). */
@RestController
@RequestMapping("/api/admin/currency-rates")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class AdminCurrencyRateController {

    private final CurrencyRateService currencyRateService;

    public AdminCurrencyRateController(CurrencyRateService currencyRateService) {
        this.currencyRateService = currencyRateService;
    }

    public record UpdateRateRequest(BigDecimal rate, String source) {
    }

    @PutMapping("/{currency}")
    public ResponseEntity<Map<String, Object>> update(@PathVariable String currency,
                                                      @RequestBody UpdateRateRequest request) {
        CurrencyRate saved = currencyRateService.updateRate(currency, request.rate(), request.source());
        return ResponseEntity.ok(Map.of(
                "currency", saved.getQuoteCurrency(),
                "baseCurrency", saved.getBaseCurrency(),
                "rate", saved.getRate(),
                "source", saved.getSource(),
                "fetchedAt", saved.getFetchedAt() == null ? "" : saved.getFetchedAt().toString()));
    }
}
