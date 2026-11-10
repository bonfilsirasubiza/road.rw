package com.roadnet.currency.repository;

import com.roadnet.currency.model.CurrencyRate;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface CurrencyRateRepository extends JpaRepository<CurrencyRate, Long> {

    Optional<CurrencyRate> findByQuoteCurrencyIgnoreCase(String quoteCurrency);
}
