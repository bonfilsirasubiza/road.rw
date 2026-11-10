package com.roadnet.service.trust;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory sliding-window rate limiter.
 *
 * <p>Each (key, action) pair keeps a rolling window of event timestamps.
 * When the window has more entries than the configured maximum, the action is
 * rejected. Windows are pruned lazily so memory stays bounded. Suitable for a
 * single-instance deployment; swap the internals for Redis when scaling out.
 */
@Service
public class RateLimiterService {

    private static final Logger log = LoggerFactory.getLogger(RateLimiterService.class);

    private final RateLimitProperties properties;
    private final Map<String, List<Long>> windows = new ConcurrentHashMap<>();

    public RateLimiterService(RateLimitProperties properties) {
        this.properties = properties;
    }

    /** Number of allowed events per window for an action (default rule when unconfigured). */
    public RateLimitProperties.Rule ruleFor(String action) {
        RateLimitProperties.Rule rule = properties.getActions().get(action);
        return rule == null ? properties.getDefaultRule() : rule;
    }

    /**
     * Returns {@code true} when an event for the given key+action is allowed
     * (and records it), {@code false} when the limit has been exceeded.
     */
    public boolean tryConsume(String key, String action) {
        if (key == null || key.isBlank() || action == null || action.isBlank()) {
            return true;
        }
        RateLimitProperties.Rule rule = ruleFor(action);
        long windowMillis = rule.getWindowSeconds() * 1000L;
        long now = Instant.now().toEpochMilli();
        String mapKey = action + ":" + key;

        List<Long> events = windows.computeIfAbsent(mapKey, k -> new java.util.concurrent.CopyOnWriteArrayList<>());
        synchronized (events) {
            events.removeIf(t -> now - t > windowMillis);
            if (events.size() >= rule.getMax()) {
                if (events.size() == rule.getMax()) {
                    log.warn("[RATE-LIMIT] action={} key={} blocked ({} in {}s)", action, key, rule.getMax(), rule.getWindowSeconds());
                }
                return false;
            }
            events.add(now);
            return true;
        }
    }

    /** Clears every counter (used by tests and admin tooling). */
    public void reset() {
        windows.clear();
    }
}