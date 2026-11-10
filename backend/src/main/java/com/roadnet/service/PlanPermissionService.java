package com.roadnet.service;

import com.roadnet.exception.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Server-side plan permission checks for stories (reused by Part 2 chat).
 *
 * <p>The plan is resolved from the member's active subscription row (newest
 * first), falling back to the legacy `users.subscription_tier`. Permissions are
 * read from `plan_permissions`, so Super Admin edits take effect immediately and
 * a crafted request cannot bypass a limit the UI shows as locked.
 */
@Service
public class PlanPermissionService {

    private final JdbcTemplate jdbc;

    public PlanPermissionService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public String planKindFor(Long userId) {
        try {
            List<String> kinds = jdbc.queryForList("""
                    SELECT p.kind
                    FROM subscriptions s
                    JOIN plans p ON p.id = s.plan_id
                    WHERE s.user_id = ? AND s.active = TRUE
                      AND (s.expires_at IS NULL OR s.expires_at > NOW())
                    ORDER BY s.created_at DESC
                    LIMIT 1
                    """, String.class, userId);
            if (!kinds.isEmpty() && kinds.get(0) != null) {
                return kinds.get(0);
            }
        } catch (Exception ignored) {
            // fall through to legacy tier
        }
        try {
            String tier = jdbc.queryForObject(
                    "SELECT subscription_tier FROM users WHERE id = ?", String.class, userId);
            if ("PLATINUM".equalsIgnoreCase(tier)) return "platinum";
            if ("PLUS".equalsIgnoreCase(tier) || "GOLD".equalsIgnoreCase(tier)) return "monthly";
        } catch (Exception ignored) {
            // free
        }
        return "free";
    }

    public Map<String, String> permissionsFor(Long userId) {
        Map<String, String> out = new LinkedHashMap<>();
        out.put("max_stories_per_day", "1");
        out.put("max_story_duration_days", "1");
        out.put("max_video_length_seconds", "30");
        out.put("music_allowed", "false");
        out.put("view_limit", "public");
        out.put("replies_allowed", "false");
        out.put("highlights_allowed", "false");
        try {
            jdbc.query("""
                    SELECT pp.key, pp.value
                    FROM plan_permissions pp
                    JOIN plans p ON p.id = pp.plan_id
                    WHERE p.kind = ? AND pp.is_active = TRUE
                    """, rs -> {
                out.put(rs.getString("key"), rs.getString("value"));
            }, planKindFor(userId));
        } catch (Exception ignored) {
            // defaults above
        }
        return out;
    }

    public int maxDurationDays(Long userId) {
        return parse(permissionsFor(userId).get("max_story_duration_days"), 1);
    }

    public boolean musicAllowed(Long userId) {
        return Boolean.parseBoolean(permissionsFor(userId).getOrDefault("music_allowed", "false"));
    }

    public void assertCanCreateStory(Long userId, int requestedDays, boolean withMusic) {
        Map<String, String> perms = permissionsFor(userId);
        int maxDays = parse(perms.get("max_story_duration_days"), 1);
        int maxPerDay = parse(perms.get("max_stories_per_day"), 1);
        if (requestedDays > maxDays) {
            throw new ApiException(
                    "Your plan allows stories up to " + maxDays + " day(s). Upgrade to keep it longer.",
                    HttpStatus.PAYMENT_REQUIRED);
        }
        if (withMusic && !Boolean.parseBoolean(perms.getOrDefault("music_allowed", "false"))) {
            throw new ApiException("Adding music to stories needs a paid plan.",
                    HttpStatus.PAYMENT_REQUIRED);
        }
        try {
            Long today = jdbc.queryForObject("""
                    SELECT COUNT(*) FROM stories
                    WHERE author_id = ? AND created_at >= CURRENT_DATE
                    """, Long.class, userId);
            if (today != null && today >= maxPerDay) {
                throw new ApiException(
                        "You have reached today's story limit (" + maxPerDay + "). Upgrade for more.",
                        HttpStatus.PAYMENT_REQUIRED);
            }
        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ignored) {
            // if the count query fails, do not block the publish
        }
    }

    private int parse(String value, int fallback) {
        try {
            return Integer.parseInt(String.valueOf(value).trim());
        } catch (Exception ex) {
            return fallback;
        }
    }
}
