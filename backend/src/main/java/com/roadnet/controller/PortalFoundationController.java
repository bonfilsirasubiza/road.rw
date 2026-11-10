package com.roadnet.controller;

import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.PlanPermissionService;
import com.roadnet.service.PortalPlanPurchaseService;
import com.roadnet.service.PortalSettingsService;
import com.roadnet.service.TickService;
import com.roadnet.service.WealthLevelService;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Shared foundation endpoints for the Individual portal (Part 1).
 * Everything here reads real rows; no counters are mocked.
 */
@RestController
public class PortalFoundationController {

    private static final Set<String> RELATIONSHIP_VALUES = Set.of(
            "single", "single_mother", "single_father", "divorced", "widowed",
            "in_a_relationship", "prefer_not_to_say", "other");

    private final JdbcTemplate jdbc;
    private final TickService ticks;
    private final WealthLevelService wealth;
    private final PlanPermissionService planPermissions;
    private final PortalSettingsService settings;
    private final PortalPlanPurchaseService planPurchases;

    public PortalFoundationController(JdbcTemplate jdbc, TickService ticks, WealthLevelService wealth,
                                      PlanPermissionService planPermissions, PortalSettingsService settings,
                                      PortalPlanPurchaseService planPurchases) {
        this.jdbc = jdbc;
        this.ticks = ticks;
        this.wealth = wealth;
        this.planPermissions = planPermissions;
        this.settings = settings;
        this.planPurchases = planPurchases;
    }

    private User me() {
        User user = CurrentUser.get();
        if (user == null) throw new ApiException("Not authenticated", HttpStatus.UNAUTHORIZED);
        return user;
    }

    @GetMapping("/api/portal/me/ticks")
    public Map<String, Object> myTicks() {
        return ticks.summaryFor(me().getId());
    }

    @GetMapping("/api/portal/me/wealth")
    public Map<String, Object> myWealth() {
        return wealth.badgeFor(me().getId());
    }

    @GetMapping("/api/portal/ticks/legend")
    public Map<String, Object> tickLegend() {
        return Map.of("legend", ticks.legend(), "thresholds", Map.of(
                "generous", settings.getLong("generous_threshold", 100),
                "gentleman", settings.getLong("gentleman_threshold", 150),
                "metric", settings.get("tick_metric", "given")));
    }

    @GetMapping("/api/portal/settings/public")
    public Map<String, String> publicSettings() {
        return settings.publicSettings();
    }

    @GetMapping("/api/portal/plans")
    public List<Map<String, Object>> plans() {
        List<Map<String, Object>> out = new ArrayList<>();
        jdbc.query("""
                SELECT p.id, p.name, p.price_frw, p.duration_days, p.kind, p.tier, p.sort_order,
                       COALESCE(json_object_agg(pp.key, pp.value) FILTER (WHERE pp.key IS NOT NULL), '{}'::json) AS permissions
                FROM plans p
                LEFT JOIN plan_permissions pp ON pp.plan_id = p.id AND pp.is_active = TRUE
                WHERE p.is_active = TRUE
                GROUP BY p.id, p.name, p.price_frw, p.duration_days, p.kind, p.tier, p.sort_order
                ORDER BY p.sort_order
                """, rs -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", rs.getLong("id"));
            m.put("name", rs.getString("name"));
            m.put("priceFrw", rs.getLong("price_frw"));
            m.put("durationDays", rs.getInt("duration_days"));
            m.put("kind", rs.getString("kind"));
            m.put("tier", rs.getString("tier"));
            m.put("permissions", rs.getString("permissions"));
            out.add(m);
        });
        return out;
    }

    @PostMapping("/api/portal/plans/purchase")
    public Map<String, Object> purchasePlan(@RequestBody PurchaseBody body) {
        return planPurchases.purchase(me().getId(), body.kind(), body.idempotencyKey());
    }

    @GetMapping("/api/portal/me/plan-permissions")
    public Map<String, Object> myPlanPermissions() {
        Long id = me().getId();
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("plan", planPermissions.planKindFor(id));
        out.put("permissions", planPermissions.permissionsFor(id));
        out.put("storyMaxDurationDays", planPermissions.maxDurationDays(id));
        out.put("musicAllowed", planPermissions.musicAllowed(id));
        return out;
    }

    @GetMapping("/api/portal/me/profile-fields")
    public Map<String, Object> myProfileFields() {
        Long id = me().getId();
        try {
            return jdbc.queryForMap("""
                    SELECT bio, relationship_status, is_road_manager, road_manager_enabled_at,
                           profile_photo_original, profile_photo_filtered, profile_photo_filter
                    FROM users WHERE id = ?
                    """, id);
        } catch (Exception ex) {
            return Map.of();
        }
    }

    @PostMapping("/api/portal/profile")
    public Map<String, Object> updateProfileFields(@RequestBody ProfileFields body) {
        Long id = me().getId();
        String bio = body.bio() == null ? null : body.bio().trim();
        if (bio != null && bio.length() > 200) {
            throw new ApiException("Bio must be 200 characters or fewer", HttpStatus.BAD_REQUEST);
        }
        String relationship = body.relationshipStatus();
        if (relationship != null && !relationship.isBlank()
                && !RELATIONSHIP_VALUES.contains(relationship)) {
            throw new ApiException("Unknown personal situation", HttpStatus.BAD_REQUEST);
        }
        if (relationship != null && relationship.isBlank()) relationship = null;
        jdbc.update("UPDATE users SET bio = ?, relationship_status = ? WHERE id = ?", bio, relationship, id);
        return jdbc.queryForMap("""
                SELECT bio, relationship_status FROM users WHERE id = ?
                """, id);
    }

    @PostMapping("/api/portal/road-manager")
    public Map<String, Object> setRoadManager(@RequestBody RoadManagerBody body) {
        Long id = me().getId();
        boolean enable = Boolean.TRUE.equals(body.enabled());
        if (enable && !"platinum".equals(planPermissions.planKindFor(id))) {
            throw new ApiException("Road Manager requires the Platinum plan.",
                    HttpStatus.PAYMENT_REQUIRED);
        }
        jdbc.update("""
                UPDATE users
                SET is_road_manager = ?,
                    road_manager_enabled_at = CASE WHEN ? THEN NOW() ELSE NULL END
                WHERE id = ?
                """, enable, enable, id);
        return Map.of(
                "enabled", enable,
                "active", ticks.isRoadManagerActive(id),
                "ticks", ticks.ticksFor(id));
    }

    @PostMapping("/api/portal/engagement")
    public Map<String, Object> recordEngagement(@RequestBody EngagementBody body) {
        Long actor = me().getId();
        String type = body.type() == null ? "" : body.type().trim().toUpperCase();
        if (!Set.of("LIKE", "COMMENT", "SUBSCRIBE", "FOLLOW", "SHARE", "REACTION").contains(type)) {
            throw new ApiException("Unsupported engagement type", HttpStatus.BAD_REQUEST);
        }
        ticks.record(actor, body.targetUserId(), type, body.referenceType(), body.referenceId());
        return Map.of("recorded", true, "summary", ticks.summaryFor(actor));
    }

    private long count(String sql, Object... args) {
        try {
            Long n = jdbc.queryForObject(sql, Long.class, args);
            return n == null ? 0 : n;
        } catch (Exception ex) {
            return 0;
        }
    }

    public record ProfileFields(@Size(max = 200) String bio, String relationshipStatus) {
    }

    public record RoadManagerBody(Boolean enabled) {
    }

    public record EngagementBody(Long targetUserId, String type, String referenceType, Long referenceId) {
    }

    public record PurchaseBody(String kind, String idempotencyKey) {
    }
}
