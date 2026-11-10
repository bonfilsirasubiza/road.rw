package com.roadnet.repository;

import com.roadnet.model.IntroductionRateLimitConfig;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface IntroductionRateLimitConfigRepository extends JpaRepository<IntroductionRateLimitConfig, Long> {
    Optional<IntroductionRateLimitConfig> findByTier(String tier);
}
