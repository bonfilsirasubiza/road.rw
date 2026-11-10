package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.exception.ErrorCodes;
import com.roadnet.model.User;
import com.roadnet.model.enums.PlatformFeature;
import com.roadnet.model.enums.Role;
import com.roadnet.model.enums.SubscriptionTier;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * The one place that answers "may this account use that feature?".
 *
 * <p>Every gated API route calls {@link #require(User, PlatformFeature)} and
 * every lock icon in the UI is driven by {@link #matrix(User)}, which is served
 * to the client verbatim. Because both read this matrix, a crafted API call
 * cannot get past a control that looks locked, and a locked control can never
 * hide something the server would allow.
 *
 * <p>Refusals carry a machine code so the client can react rather than just
 * print: {@code PLAN_REQUIRED} + {@code required: "gold"} opens the upgrade
 * modal for that exact plan, {@code FORBIDDEN} means the role is too low and no
 * amount of upgrading will help.
 *
 * <h2>Plans</h2>
 * {@code FREE < PLUS < GOLD < PLATINUM} (legacy {@code PREMIUM} normalises to
 * {@code PLATINUM}).
 *
 * <ul>
 *   <li>{@code chat_unlimited} — any paid tier. PLUS already had uncapped
 *       messaging before this matrix existed; capping it at 10/24h would
 *       silently downgrade paying members, so "free tier is capped" is read as
 *       "paid tier is not".</li>
 *   <li>{@code voice_video}, {@code file_share}, {@code passport} — GOLD or
 *       above, per the product rules.</li>
 *   <li>{@code road_manager} — PLATINUM only.</li>
 *   <li>{@code content_management} — SUPER_ADMIN only (a role, not a plan).</li>
 *   <li>{@code admin_panel} — any staff role.</li>
 * </ul>
 */
@Service
public class PlanAccessService {

    /** Roles that reach the staff back office (see {@link Role}). */
    private static final Map<Role, String> ROLE_FAMILY = Map.of(
            Role.USER, "user",
            Role.SUPER_ADMIN, "super_admin",
            Role.TRUST_SAFETY_MODERATOR, "admin",
            Role.CONTENT_MODERATOR, "admin",
            Role.FINANCE_ADMIN, "admin",
            Role.SUPPORT_AGENT, "admin",
            Role.ANALYST_READONLY, "admin");

    public static final String UPGRADE_MESSAGE =
            "Upgrade to unlock this feature.";

    private final AccessFormulaService accessFormula;

    public PlanAccessService(AccessFormulaService accessFormula) {
        this.accessFormula = accessFormula;
    }

    // ------------------------------------------------------------------ plan

    /** Legacy PREMIUM folded into PLATINUM; null treated as FREE. */
    public SubscriptionTier tierOf(User user) {
        return accessFormula.normalize(user == null ? null : user.getSubscriptionTier());
    }

    /**
     * Lower-cased tier name as stored ({@code free}, {@code plus}, {@code gold},
     * {@code platinum}). Comparisons go through {@link #planRank(User)} — this is
     * only for display and for the {@code required} hints.
     */
    public String planOf(User user) {
        return tierOf(user).name().toLowerCase();
    }

    /** Numeric ordering used by every "plan &gt;= X" rule. */
    public int planRank(User user) {
        return switch (tierOf(user)) {
            case FREE -> 0;
            case PLUS -> 1;
            case GOLD -> 2;
            case PLATINUM -> 3;
            default -> 0;
        };
    }

    // ------------------------------------------------------------------ role

    /** {@code user}, {@code admin} or {@code super_admin}. */
    public String roleOf(User user) {
        Role role = user == null ? null : user.getRole();
        if (role == null) {
            return "user";
        }
        return ROLE_FAMILY.getOrDefault(role, "user");
    }

    public boolean isAdmin(User user) {
        return !"user".equals(roleOf(user));
    }

    public boolean isSuperAdmin(User user) {
        return "super_admin".equals(roleOf(user));
    }

    // ------------------------------------------------------------------ gate

    /** The actual rule. Pure, no side effects, safe to call from the UI mirror. */
    public boolean can(User user, PlatformFeature feature) {
        if (user == null || feature == null) {
            return false;
        }
        return switch (feature) {
            case CHAT_UNLIMITED -> planRank(user) >= 1;
            case VOICE_VIDEO, FILE_SHARE, PASSPORT -> planRank(user) >= 2;
            case ROAD_MANAGER -> planRank(user) >= 3;
            case CONTENT_MANAGEMENT -> isSuperAdmin(user);
            case ADMIN_PANEL -> isAdmin(user);
        };
    }

    /**
     * The plan that unlocks {@code feature}, or {@code null} when the gate is a
     * role gate (no upgrade can help). This is what the upgrade modal reads to
     * say "Gold required" instead of a generic message.
     */
    public String requiredPlan(User user, PlatformFeature feature) {
        return switch (feature) {
            case CHAT_UNLIMITED, VOICE_VIDEO, FILE_SHARE, PASSPORT -> "gold";
            case ROAD_MANAGER -> "platinum";
            case CONTENT_MANAGEMENT, ADMIN_PANEL -> null;
        };
    }

    /**
     * Refuses the operation.
     *
     * @throws ApiException 403 {@code PLAN_REQUIRED} + {@code required} when a
     *                      better plan unlocks it, 403 {@code FORBIDDEN} when
     *                      the gate is a role gate
     */
    public void require(User user, PlatformFeature feature) {
        if (can(user, feature)) {
            return;
        }
        String required = requiredPlan(user, feature);
        if (required == null) {
            throw new ApiException("You do not have permission to use this feature.",
                    HttpStatus.FORBIDDEN, ErrorCodes.FORBIDDEN,
                    Map.of("feature", feature.wire()));
        }
        throw new ApiException(
                featureCopy(feature) + " " + UPGRADE_MESSAGE,
                HttpStatus.FORBIDDEN,
                ErrorCodes.PLAN_REQUIRED,
                Map.of("required", required, "feature", feature.wire()));
    }

    /** Role gates refuse with FORBIDDEN (never PLAN_REQUIRED — money cannot help). */
    public void requireRole(User user, PlatformFeature feature) {
        if (!can(user, feature)) {
            throw new ApiException("You do not have permission to use this feature.",
                    HttpStatus.FORBIDDEN, ErrorCodes.FORBIDDEN,
                    Map.of("feature", feature.wire()));
        }
    }

    private String featureCopy(PlatformFeature feature) {
        return switch (feature) {
            case VOICE_VIDEO -> "Voice and video calls are a paid feature.";
            case FILE_SHARE -> "Sending files in chat is a paid feature.";
            case PASSPORT -> "Road Passport is a paid feature.";
            case ROAD_MANAGER -> "Road Manager requires the Platinum plan.";
            case CHAT_UNLIMITED -> "Unlimited messaging is a paid feature.";
            default -> UPGRADE_MESSAGE;
        };
    }

    // ------------------------------------------------------------------ wire

    /**
     * The full gate map for one account. Shipped to the client so lock icons,
     * upgrade copy and the server agree from a single source.
     */
    public Map<String, Object> matrix(User user) {
        Map<String, Object> features = new LinkedHashMap<>();
        for (PlatformFeature feature : PlatformFeature.values()) {
            features.put(feature.wire(), can(user, feature));
        }
        Map<String, Object> required = new LinkedHashMap<>();
        for (PlatformFeature feature : PlatformFeature.values()) {
            String plan = requiredPlan(user, feature);
            if (plan != null) {
                required.put(feature.wire(), plan);
            }
        }
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("plan", planOf(user));
        result.put("tier", tierOf(user).name());
        result.put("role", roleOf(user));
        result.put("features", features);
        result.put("required", required);
        return result;
    }
}