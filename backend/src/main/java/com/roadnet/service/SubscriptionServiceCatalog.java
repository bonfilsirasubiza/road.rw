package com.roadnet.service;

import com.roadnet.model.enums.SubscriptionTier;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Catalogue of every service a ROAD.rw subscription can unlock, grouped by category.
 *
 * <p>The catalogue is the single source of truth for what each tier lists on the Subscription
 * page (plan cards + full comparison matrix). It complements the numeric feature flags of
 * {@link AccessFormulaService} — flags drive enforcement, this drives the client-facing list
 * of services per plan.
 */
@Component
public class SubscriptionServiceCatalog {

    public record ServiceItem(String key, String label, String category, Set<SubscriptionTier> tiers) {}

    private static final String DISCOVERY = "Discovery & Matching";
    private static final String COMMUNICATION = "Communication";
    private static final String PROFILE = "Profile & Media";
    private static final String EVENTS = "Events & Experiences";
    private static final String REWARDS = "Rewards & Cards";
    private static final String BOOSTS = "Boosts & Visibility";
    private static final String TRUST = "Trust, Safety & Support";

    private static final Set<SubscriptionTier> ALL =
            EnumSet.of(SubscriptionTier.FREE, SubscriptionTier.PLUS, SubscriptionTier.GOLD, SubscriptionTier.PLATINUM);
    private static final Set<SubscriptionTier> PAID =
            EnumSet.of(SubscriptionTier.PLUS, SubscriptionTier.GOLD, SubscriptionTier.PLATINUM);
    private static final Set<SubscriptionTier> PREMIUM =
            EnumSet.of(SubscriptionTier.GOLD, SubscriptionTier.PLATINUM);
    private static final Set<SubscriptionTier> MAX =
            EnumSet.of(SubscriptionTier.PLATINUM);

    private static final List<ServiceItem> CATALOG = List.of(
            // -------- Discovery & Matching --------
            new ServiceItem("basic-matching", "Basic matching & compatibility score", DISCOVERY, ALL),
            new ServiceItem("advanced-filters", "Advanced compatibility filters (age, country, intention, language)", DISCOVERY, PAID),
            new ServiceItem("unlimited-likes", "Unlimited likes — no daily cap", DISCOVERY, PAID),
            new ServiceItem("daily-like-limit", "Daily like limit (upgrade to remove)", DISCOVERY, FREE_INCLUDED_YET_LIMITED()),
            new ServiceItem("see-who-liked", "See who liked you before matching", DISCOVERY, PAID),
            new ServiceItem("rewinds", "Rewinds to undo a pass on Discover", DISCOVERY, PAID),
            new ServiceItem("passport", "Passport / travel mode — match abroad", DISCOVERY, PAID),
            new ServiceItem("incognito", "Incognito browsing — control who sees you", DISCOVERY, PREMIUM),
            new ServiceItem("priority-discover", "Priority placement in Discover queues", DISCOVERY, PAID),
            new ServiceItem("concierge-matchmaking", "Concierge matchmaking — curated introductions", DISCOVERY, MAX),

            // -------- Communication --------
            new ServiceItem("introductions", "Intentional introductions & connection chat", COMMUNICATION, ALL),
            new ServiceItem("verified-first", "Message verified members first", COMMUNICATION, ALL),
            new ServiceItem("read-receipts", "Read receipts", COMMUNICATION, PAID),
            new ServiceItem("voice-video-intros", "Voice & video introductions", COMMUNICATION, PREMIUM),
            new ServiceItem("priority-messages", "Priority message delivery", COMMUNICATION, PREMIUM),
            new ServiceItem("unlimited-intros", "Extra introductions beyond the free quota", COMMUNICATION, PAID),
            new ServiceItem("direct-line", "Direct line to the ROAD.rw team", COMMUNICATION, MAX),

            // -------- Profile & Media --------
            new ServiceItem("pictures-video", "Pictures & video gallery", PROFILE, PAID),
            new ServiceItem("profile-spotlight", "Profile spotlight on your city feed", PROFILE, PREMIUM),
            new ServiceItem("verified-photo", "Verified photo badge", PROFILE, ALL),
            new ServiceItem("story-highlights", "Story highlights on your profile", PROFILE, PREMIUM),
            new ServiceItem("profile-analytics", "Profile view analytics", PROFILE, PREMIUM),

            // -------- Events & Experiences --------
            new ServiceItem("standard-events", "Standard ROAD events", EVENTS, ALL),
            new ServiceItem("premium-events", "Premium event access", EVENTS, PAID),
            new ServiceItem("vip-experiences", "VIP experiences", EVENTS, ALL),
            new ServiceItem("event-early-access", "Early access to event tickets", EVENTS, PAID),
            new ServiceItem("marketplace-discount", "Marketplace experience discount", EVENTS, PREMIUM),
            new ServiceItem("qr-fastlane", "QR check-in fast lane", EVENTS, PAID),
            new ServiceItem("private-vip-tables", "Private VIP table bookings", EVENTS, MAX),

            // -------- Rewards & Cards --------
            new ServiceItem("road-points", "Earn Road Points on eligible actions", REWARDS, ALL),
            new ServiceItem("road-points-boost", "Road Points multiplier on purchases", REWARDS, PAID),
            new ServiceItem("road-cards", "Road Card gifting", REWARDS, ALL),
            new ServiceItem("premium-cards", "Premium collectible card catalogue", REWARDS, PAID),
            new ServiceItem("generous-wealth-badges", "Generous & Wealth badges", REWARDS, PREMIUM),
            new ServiceItem("monthly-bonus", "Monthly wallet bonus", REWARDS, PREMIUM),
            new ServiceItem("platinum-rewards-drop", "Platinum-only quarterly rewards drop", REWARDS, MAX),

            // -------- Boosts & Visibility --------
            new ServiceItem("weekly-boosts", "Weekly purchased boosts", BOOSTS, ALL),
            new ServiceItem("profile-boost", "Profile boost to the top of Discover", BOOSTS, PAID),
            new ServiceItem("super-spotlight", "Super spotlight (city-wide visibility)", BOOSTS, PREMIUM),
            new ServiceItem("status-visibility", "Road Status priority visibility stacking", BOOSTS, ALL),

            // -------- Trust, Safety & Support --------
            new ServiceItem("safety-center", "Safety center, reporting & blocking", TRUST, ALL),
            new ServiceItem("identity-review", "Identity verification review", TRUST, ALL),
            new ServiceItem("verification-fasttrack", "Verification fast-track", TRUST, PAID),
            new ServiceItem("priority-support", "24/7 priority support", TRUST, PREMIUM),
            new ServiceItem("account-audit", "Account security & audit history", TRUST, ALL),
            new ServiceItem("dedicated-manager", "Dedicated account manager", TRUST, MAX)
    );

    /** Free includes the daily like allowance as a listed service (it is the cap, not an unlock). */
    private static Set<SubscriptionTier> FREE_INCLUDED_YET_LIMITED() {
        return EnumSet.of(SubscriptionTier.FREE);
    }

    private static SubscriptionTier normalize(SubscriptionTier t) {
        if (t == null) {
            return SubscriptionTier.FREE;
        }
        return t == SubscriptionTier.PREMIUM ? SubscriptionTier.PLATINUM : t;
    }

    /** Full catalogue with the tiers that include each service (for `/subscription/services`). */
    public List<Map<String, Object>> catalog() {
        List<Map<String, Object>> rows = new ArrayList<>();
        for (ServiceItem s : CATALOG) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("key", s.key());
            m.put("label", s.label());
            m.put("category", s.category());
            m.put("tiers", s.tiers().stream().map(Enum::name).toList());
            rows.add(m);
        }
        return rows;
    }

    /** Catalogue annotated with whether the given tier includes each service (for the current user). */
    public List<Map<String, Object>> catalogFor(SubscriptionTier tier) {
        SubscriptionTier t = normalize(tier);
        List<Map<String, Object>> rows = new ArrayList<>();
        for (ServiceItem s : CATALOG) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("key", s.key());
            m.put("label", s.label());
            m.put("category", s.category());
            m.put("included", s.tiers().contains(t));
            m.put("tiers", s.tiers().stream().map(Enum::name).toList());
            rows.add(m);
        }
        return rows;
    }

    /** Plain labels of the services included by a tier (for the plan cards). */
    public List<String> forTier(SubscriptionTier tier) {
        SubscriptionTier t = normalize(tier);
        List<String> labels = new ArrayList<>();
        for (ServiceItem s : CATALOG) {
            if (s.tiers().contains(t)) {
                labels.add(s.label());
            }
        }
        return labels;
    }

    /** Distinct categories in display order. */
    public List<String> categories() {
        List<String> cats = new ArrayList<>();
        for (ServiceItem s : CATALOG) {
            if (!cats.contains(s.category())) {
                cats.add(s.category());
            }
        }
        return cats;
    }
}
