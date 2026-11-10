package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.model.UserSubscription;
import com.roadnet.model.enums.SubscriptionTier;
import com.roadnet.model.enums.UserSubscriptionStatus;
import com.roadnet.repository.UserRepository;
import com.roadnet.repository.UserSubscriptionRepository;
import com.roadnet.rewards.model.RoadStatus;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * ROAD-NET-STRATEGY-DOC §15 — Road.rw Access Formula.
 *
 * <p>Subscription opens the door, Status determines how far you can go.
 * A Free user with Road Star status can earn priority visibility and VIP access;
 * a Platinum subscriber who never participates does not automatically get Road Star privileges.</p>
 */
@Service
public class AccessFormulaService {

    private final UserRepository userRepository;
    private final UserSubscriptionRepository userSubscriptionRepository;
    private final SubscriptionServiceCatalog serviceCatalog;

    public AccessFormulaService(UserRepository userRepository,
                                UserSubscriptionRepository userSubscriptionRepository,
                                SubscriptionServiceCatalog serviceCatalog) {
        this.userRepository = userRepository;
        this.userSubscriptionRepository = userSubscriptionRepository;
        this.serviceCatalog = serviceCatalog;
    }

    /**
     * Check if a user is eligible for Road Manager:
     * - Must have PLATINUM subscription (normalized)
     * - Must have an ACTIVE paid subscription (any channel)
     *
     * <p>Road Manager is a paid capability, so paying for Platinum is what
     * unlocks it. Requiring the subscription to have been bought
     * {@code IN_PERSON} as well left members who paid online with a paid
     * Platinum plan but no Road Manager, which reads as a billing bug to them.
     */
    public boolean isRoadManagerEligible(User user) {
        if (user == null) return false;
        SubscriptionTier tier = normalize(user.getSubscriptionTier());
        if (tier != SubscriptionTier.PLATINUM) return false;

        // Any active, paid subscription on the Platinum tier unlocks it.
        return userSubscriptionRepository.findByUserIdOrderByStartedAtDesc(user.getId()).stream()
                .filter(s -> s.getStatus() == UserSubscriptionStatus.ACTIVE)
                .anyMatch(s -> s.getSource() != null && !"FREE".equalsIgnoreCase(s.getSource()));
    }

    /**
     * Batch form of {@link #isRoadManagerEligible(User)} that resolves the whole
     * set in one query. Callers rendering many users at once (Discover) should
     * prefer this to avoid one subscription lookup per candidate.
     *
     * @return the subset of {@code users} that is Road Manager eligible
     */
    public Set<Long> roadManagerEligibleIds(Collection<User> users) {
        if (users == null || users.isEmpty()) {
            return Set.of();
        }
        // Only Platinum-tier members can qualify, so filter before querying.
        List<Long> platinumIds = users.stream()
                .filter(u -> u != null && u.getId() != null)
                .filter(u -> normalize(u.getSubscriptionTier()) == SubscriptionTier.PLATINUM)
                .map(User::getId)
                .toList();
        if (platinumIds.isEmpty()) {
            return Set.of();
        }
        return new HashSet<>(userSubscriptionRepository.findRoadManagerEligibleUserIds(platinumIds));
    }

    /** Map legacy PREMIUM to the canonical PLATINUM of the Access Formula. */
    public SubscriptionTier normalize(SubscriptionTier t) {
        if (t == null) {
            return SubscriptionTier.FREE;
        }
        return t == SubscriptionTier.PREMIUM ? SubscriptionTier.PLATINUM : t;
    }

    /** Per-plan purchased boost allowance (STRATEGY §15 "Boosts" column). 0 = unlimited. */
    public int boostAllowance(SubscriptionTier t) {
        switch (normalize(t)) {
            case FREE: return 1;
            case PLUS: return 2;
            case GOLD: return 4;
            default: return 0;
        }
    }

    /** Daily "like"/introduction allowance for matching (STRATEGY §15 "Unlimited likes"). 0 = unlimited. */
    public int dailyLikeLimit(SubscriptionTier t) {
        return normalize(t) == SubscriptionTier.FREE ? 10 : 0;
    }

    public boolean premiumCards(SubscriptionTier t) {
        return normalize(t) != SubscriptionTier.FREE;
    }

    /** Premium events: Free —, Plus = status-dependent (Connector+), Gold/Platinum ✓. */
    public boolean premiumEvents(SubscriptionTier t, RoadStatus status) {
        switch (normalize(t)) {
            case GOLD:
            case PLATINUM: return true;
            case PLUS: return status != null && status.ordinal() >= RoadStatus.CONNECTOR.ordinal();
            default: return false;
        }
    }

    /** Priority visibility bump (STRATEGY §15): Free earns via Status; higher plans stack visibility. */
    public int priorityVisibility(SubscriptionTier t, RoadStatus status) {
        int fromStatus = 0;
        if (status != null && status.ordinal() >= RoadStatus.EXPLORER.ordinal()) {
            fromStatus = 1;
        }
        if (status != null && status.ordinal() >= RoadStatus.ADVENTURER.ordinal()) {
            fromStatus = 2;
        }
        int fromPlan;
        switch (normalize(t)) {
            case GOLD: fromPlan = 2; break;
            case PLATINUM: fromPlan = 3; break;
            case PLUS: fromPlan = 1; break;
            default: fromPlan = 0;
        }
        if (normalize(t) == SubscriptionTier.FREE) {
            return Math.min(3, fromStatus);
        }
        return Math.min(3, fromPlan + (fromStatus > 1 ? fromStatus : 0));
    }

    /** Feature gate helper used by every service. */
    public void require(boolean allowed, String feature) {
        if (!allowed) {
            throw new ApiException(
                    feature + " requires a higher plan or earned Road Status. Upgrade or keep contributing to unlock it (STRATEGY §15).",
                    HttpStatus.FORBIDDEN);
        }
    }

    public User requireUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
    }

    /** Full §15 matrix for the current user, with live plan + status context. */
    public Map<String, Object> access(Long userId) {
        User u = requireUser(userId);
        SubscriptionTier tier = normalize(u.getSubscriptionTier());
        RoadStatus status = RoadStatus.forPoints(u.getPointsBalance());
        boolean premiumDiscovery = u.getPremiumDiscoveryUntil() != null
                && u.getPremiumDiscoveryUntil().isAfter(LocalDateTime.now());

        Map<String, Object> m = new LinkedHashMap<>();
        m.put("plan", tier.name());
        m.put("roadStatus", status.name());
        m.put("statusLabel", status.getLabel());
        m.put("premiumDiscovery", premiumDiscovery);
        m.put("premiumDiscoveryUntil", u.getPremiumDiscoveryUntil());

        Map<String, Object> features = new LinkedHashMap<>();
        features.put("basicMatching", true);
        features.put("unlimitedLikes", tier != SubscriptionTier.FREE);
        features.put("dailyLikeLimit", dailyLikeLimit(tier));
        features.put("messagingVerifiedOnly", true);
        features.put("cardAccess", true);
        features.put("premiumCards", premiumCards(tier));
        features.put("rewinds", tier != SubscriptionTier.FREE);
        features.put("passport", tier == SubscriptionTier.GOLD || tier == SubscriptionTier.PLATINUM);
        features.put("picturesVideo", tier != SubscriptionTier.FREE);
        features.put("premiumEvents", premiumEvents(tier, status));
        features.put("vipExperiences", true);
        features.put("generousWealthBadges", tier == SubscriptionTier.GOLD || tier == SubscriptionTier.PLATINUM);
        features.put("priorityVisibility", priorityVisibility(tier, status));

        Map<String, Object> boosts = new LinkedHashMap<>();
        boosts.put("allowancePerWeek", boostAllowance(tier));
        boosts.put("type", tier == SubscriptionTier.GOLD ? "More + Status bonus"
                : tier == SubscriptionTier.PLATINUM ? "Maximum" : tier == SubscriptionTier.PLUS ? "More" : "Limited");
        m.put("features", features);
        m.put("boosts", boosts);

        // Full client-facing service list for this tier (grouped catalogue with included flags).
        m.put("services", serviceCatalog.catalogFor(tier));
        m.put("serviceCategories", serviceCatalog.categories());
        m.put("serviceCount", serviceCatalog.forTier(tier).size());
        m.put("rule", "Subscription opens the door. Status determines how far you can go.");
        return m;
    }
}