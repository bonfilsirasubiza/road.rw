package com.roadnet.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;

/**
 * The single source of "now" for the application.
 *
 * <p>Business logic that reasons about expiry, cooldowns, windows or deadlines
 * must inject this {@link Clock} instead of calling {@code Instant.now()} /
 * {@code LocalDateTime.now()} directly. Tests replace it with a controllable
 * clock so time-dependent rules can be exercised without sleeping.
 */
@Configuration
public class ClockConfig {

    @Bean
    public Clock clock() {
        return Clock.systemUTC();
    }
}
