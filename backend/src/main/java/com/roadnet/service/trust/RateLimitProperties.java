package com.roadnet.service.trust;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Rate-limit configuration (in-memory, single-instance). Swap for a Redis
 * backend in a scaled deployment. Every required value has a safe dev default
 * so a missing env var never bricks boot in development; production overrides
 * come from environment variables.
 */
@ConfigurationProperties(prefix = "roadnet.rate-limit")
public class RateLimitProperties {

    public static final class Rule {
        private int max = 10;
        private long windowSeconds = 300;

        public int getMax() { return max; }
        public void setMax(int max) { this.max = max; }
        public long getWindowSeconds() { return windowSeconds; }
        public void setWindowSeconds(long windowSeconds) { this.windowSeconds = windowSeconds; }
    }

    /** Default rule applied when no per-action rule is configured. */
    private Rule defaultRule = new Rule();

    /** Per-action overrides keyed by a logical action name. */
    private Map<String, Rule> actions = new LinkedHashMap<>();

    private long windowSeconds = 300;

    public Rule getDefaultRule() { return defaultRule; }
    public void setDefaultRule(Rule defaultRule) { this.defaultRule = defaultRule; }
    public Map<String, Rule> getActions() { return actions; }
    public void setActions(Map<String, Rule> actions) { this.actions = actions; }
    public long getWindowSeconds() { return windowSeconds; }
    public void setWindowSeconds(long windowSeconds) { this.windowSeconds = windowSeconds; }
}