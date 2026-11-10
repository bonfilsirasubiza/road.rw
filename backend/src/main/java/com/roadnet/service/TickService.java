package com.roadnet.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Computes the trust/status ticks shown on people, matches, Say Hello and chat.
 *
 * <pre>
 *   Blue   Road Manager   enabled AND subscription active
 *   Leaf   Wealth         level 1, 2 or 3 (see WealthLevelService)
 *   Yellow Generous       more than `generous_threshold` engagement actions
 *   Green  Gentleman      more than `gentleman_threshold` follows
 *   Orange Friend         chat context only (Part 2)
 * </pre>
 *
 * Counts are actions PERFORMED by the member ("given") by default. The metric is
 * configurable via `settings.tick_metric` (given|received) and flagged for
 * product confirmation in PROGRESS_PORTAL1.md.
 */
@Service
public class TickService {

    public static final String BLUE = "road_manager";
    public static final String LEAF = "wealth";
    public static final String YELLOW = "generous";
    public static final String GREEN = "gentleman";
    public static final String ORANGE = "friend";

    private final JdbcTemplate jdbc;
    private final PortalSettingsService settings;
    private final WealthLevelService wealth;

    public TickService(JdbcTemplate jdbc, PortalSettingsService settings, WealthLevelService wealth) {
        this.jdbc = jdbc;
        this.settings = settings;
        this.wealth = wealth;
    }

    public List<Map<String, Object>> ticksFor(Long userId) {
        List<Map<String, Object>> out = new ArrayList<>();
        if (userId == null) return out;

        if (isRoadManagerActive(userId)) {
            out.add(tick(BLUE, "Road Manager", "blue", "A verified Road Manager."));
        }
        int level = wealth.levelForUser(userId);
        if (level > 0) {
            out.add(tick(LEAF, "Wealth " + level, "leaf",
                    "Wealth level " + level + " - based on standing, not the exact balance."));
        }
        long engagements = engagementCount(userId);
        long generousThreshold = settings.getLong("generous_threshold", 100);
        if (engagements > generousThreshold) {
            out.add(tick(YELLOW, "Generous", "yellow",
                    "More than " + generousThreshold + " likes, comments or subscriptions given."));
        }
        long follows = followCount(userId);
        long gentlemanThreshold = settings.getLong("gentleman_threshold", 150);
        if (follows > gentlemanThreshold) {
            out.add(tick(GREEN, "Gentleman", "green",
                    "More than " + gentlemanThreshold + " people followed."));
        }
        return out;
    }

    public boolean isRoadManagerActive(Long userId) {
        try {
            Map<String, Object> row = jdbc.queryForMap(
                    "SELECT is_road_manager, subscription_tier FROM users WHERE id = ?", userId);
            boolean enabled = Boolean.TRUE.equals(row.get("is_road_manager"));
            String tier = String.valueOf(row.get("subscription_tier"));
            return enabled && !"FREE".equalsIgnoreCase(tier);
        } catch (Exception ex) {
            return false;
        }
    }

    public long engagementCount(Long userId) {
        boolean received = "received".equalsIgnoreCase(settings.get("tick_metric", "given"));
        String column = received ? "target_user_id" : "actor_id";
        try {
            Long count = jdbc.queryForObject(
                    "SELECT COUNT(*) FROM engagement_events WHERE " + column
                            + " = ? AND type IN ('LIKE','COMMENT','SUBSCRIBE')",
                    Long.class, userId);
            return count == null ? 0 : count;
        } catch (Exception ex) {
            return 0;
        }
    }

    public long followCount(Long userId) {
        boolean received = "received".equalsIgnoreCase(settings.get("tick_metric", "given"));
        String column = received ? "userbid" : "useraid";
        try {
            Long count = jdbc.queryForObject(
                    "SELECT COUNT(*) FROM connections WHERE " + column + " = ? AND active = TRUE",
                    Long.class, userId);
            return count == null ? 0 : count;
        } catch (Exception ex) {
            return 0;
        }
    }

    /**
     * Per-member social counters shown on match cards: likes, comments and
     * subscriptions received, plus active follows (connections).
     */
    public Map<String, Object> countersFor(Long userId) {
        long likes = 0;
        long comments = 0;
        long subscribes = 0;
        try {
            List<Map<String, Object>> rows = jdbc.queryForList(
                    "SELECT type, COUNT(*) AS n FROM engagement_events"
                            + " WHERE target_user_id = ? AND type IN ('LIKE','COMMENT','SUBSCRIBE')"
                            + " GROUP BY type", userId);
            for (Map<String, Object> row : rows) {
                long n = ((Number) row.get("n")).longValue();
                switch (String.valueOf(row.get("type"))) {
                    case "LIKE" -> likes = n;
                    case "COMMENT" -> comments = n;
                    case "SUBSCRIBE" -> subscribes = n;
                    default -> { }
                }
            }
        } catch (Exception ignored) {
            // Counters are decorative social proof; never fail the feed.
        }
        long follows = 0;
        try {
            Long n = jdbc.queryForObject(
                    "SELECT COUNT(*) FROM connections WHERE (useraid = ? OR userbid = ?) AND active = TRUE",
                    Long.class, userId, userId);
            follows = n == null ? 0 : n;
        } catch (Exception ignored) {
            // Older schemas may not expose `active`; treat as no follows.
        }
        return Map.of(
                "likes", likes,
                "comments", comments,
                "subscribes", subscribes,
                "follows", follows);
    }

    /** Record an engagement action. Idempotent when a reference is supplied. */
    public void record(Long actorId, Long targetUserId, String type,
                       String referenceType, Long referenceId) {
        if (actorId == null || type == null || type.isBlank()) return;
        try {
            jdbc.update("""
                    INSERT INTO engagement_events (actor_id, target_user_id, type, reference_type, reference_id)
                    VALUES (?, ?, ?, ?, ?)
                    ON CONFLICT (actor_id, type, reference_type, reference_id)
                    WHERE reference_type IS NOT NULL AND reference_id IS NOT NULL
                    DO NOTHING
                    """, actorId, targetUserId, type.toUpperCase(), referenceType, referenceId);
        } catch (Exception ignored) {
            // Telemetry must never break the user action it observes.
        }
    }

    public Map<String, Object> summaryFor(Long userId) {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("ticks", ticksFor(userId));
        out.put("rich", isRoadManagerActive(userId) || wealth.levelForUser(userId) > 0);
        out.put("engagementCount", engagementCount(userId));
        out.put("followCount", followCount(userId));
        out.put("thresholds", Map.of(
                "generous", settings.getLong("generous_threshold", 100),
                "gentleman", settings.getLong("gentleman_threshold", 150),
                "metric", settings.get("tick_metric", "given")));
        return out;
    }

    public List<Map<String, Object>> legend() {
        List<Map<String, Object>> out = new ArrayList<>();
        out.add(tick(BLUE, "Road Manager", "blue", "Enabled Road Manager with an active plan."));
        out.add(tick(LEAF, "Wealth", "leaf", "Wealth level 1, 2 or 3 - the exact balance is private."));
        out.add(tick(YELLOW, "Generous", "yellow",
                "More than " + settings.getLong("generous_threshold", 100) + " engagement actions."));
        out.add(tick(GREEN, "Gentleman", "green",
                "More than " + settings.getLong("gentleman_threshold", 150) + " follows."));
        out.add(tick(ORANGE, "Friend", "orange", "Shown in chat when you are connected."));
        return out;
    }

    private Map<String, Object> tick(String code, String label, String color, String meaning) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("code", code);
        m.put("label", label);
        m.put("color", color);
        m.put("meaning", meaning);
        return m;
    }
}
