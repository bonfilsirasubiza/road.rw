package com.roadnet.config;

import com.roadnet.service.trust.RateLimitProperties;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Turns on scheduling (used by the OTP expiry sweep) and registers the
 * rate-limit configuration properties.
 */
@Configuration
@EnableScheduling
@EnableConfigurationProperties(RateLimitProperties.class)
public class TrustSchedulingConfig {
}