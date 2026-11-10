package com.roadnet.service.trust;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class RateLimiterServiceTest {

    private RateLimitProperties props() {
        RateLimitProperties props = new RateLimitProperties();
        RateLimitProperties.Rule defaultRule = new RateLimitProperties.Rule();
        defaultRule.setMax(2);
        defaultRule.setWindowSeconds(300);
        props.setDefaultRule(defaultRule);
        RateLimitProperties.Rule login = new RateLimitProperties.Rule();
        login.setMax(1);
        login.setWindowSeconds(60);
        props.getActions().put("login", login);
        return props;
    }

    @Test
    void allowsUpToTheLimitThenBlocks() {
        RateLimiterService limiter = new RateLimiterService(props());

        assertThat(limiter.tryConsume("1.2.3.4:user@example.com", "forgot")).isTrue();
        assertThat(limiter.tryConsume("1.2.3.4:user@example.com", "forgot")).isTrue();
        assertThat(limiter.tryConsume("1.2.3.4:user@example.com", "forgot")).isFalse();
    }

    @Test
    void keysAreScopedPerIpAndAction() {
        RateLimiterService limiter = new RateLimiterService(props());

        // 'login' action has its own tighter rule (max 1)
        assertThat(limiter.tryConsume("9.9.9.9:a@road.rw", "login")).isTrue();
        assertThat(limiter.tryConsume("9.9.9.9:a@road.rw", "login")).isFalse();

        // different IP never blocked by the other key
        assertThat(limiter.tryConsume("8.8.8.8:a@road.rw", "login")).isTrue();

        // separate action uses default rule (max 2)
        assertThat(limiter.tryConsume("9.9.9.9:a@road.rw", "register")).isTrue();
    }

    @Test
    void resetClearsAllCounters() {
        RateLimiterService limiter = new RateLimiterService(props());
        limiter.tryConsume("1.1.1.1:x", "forgot");
        limiter.tryConsume("1.1.1.1:x", "forgot");

        assertThat(limiter.tryConsume("1.1.1.1:x", "forgot")).isFalse();

        limiter.reset();

        assertThat(limiter.tryConsume("1.1.1.1:x", "forgot")).isTrue();
    }

    @Test
    void blankKeyOrActionIsNeverRejected() {
        RateLimiterService limiter = new RateLimiterService(props());

        assertThat(limiter.tryConsume("", "forgot")).isTrue();
        assertThat(limiter.tryConsume("1.1.1.1:x", "")).isTrue();
        assertThat(limiter.tryConsume(null, null)).isTrue();
    }
}