package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.Subscription;
import com.roadnet.model.User;
import com.roadnet.model.enums.SubscriptionPlan;
import com.roadnet.model.enums.SubscriptionTier;
import com.roadnet.model.enums.TransactionStatus;
import com.roadnet.repository.SubscriptionRepository;
import com.roadnet.repository.UserRepository;
import com.roadnet.rewards.model.WalletLedgerEntry;
import com.roadnet.rewards.model.WalletLedgerKind;
import com.roadnet.rewards.repository.WalletLedgerEntryRepository;
import com.roadnet.rewards.service.RewardsCoreService;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Buys a portal plan/pass with the Road Wallet and writes the matching
 * {@code subscriptions} + {@code payments} rows, so the paywall actually changes
 * access instead of only recording a charge.
 */
@Service
public class PortalPlanPurchaseService {

    private static final List<String> KINDS = List.of("daily", "monthly", "platinum");

    private final JdbcTemplate jdbc;
    private final SubscriptionRepository subscriptionRepository;
    private final UserRepository userRepository;
    private final WalletLedgerEntryRepository walletLedgerRepository;
    private final RewardsCoreService rewardsCore;

    public PortalPlanPurchaseService(JdbcTemplate jdbc,
                                     SubscriptionRepository subscriptionRepository,
                                     UserRepository userRepository,
                                     WalletLedgerEntryRepository walletLedgerRepository,
                                     RewardsCoreService rewardsCore) {
        this.jdbc = jdbc;
        this.subscriptionRepository = subscriptionRepository;
        this.userRepository = userRepository;
        this.walletLedgerRepository = walletLedgerRepository;
        this.rewardsCore = rewardsCore;
    }

    @Transactional
    public Map<String, Object> purchase(Long userId, String requestedKind, String idempotencyKey) {
        String kind = normalizeKind(requestedKind);
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));

        Map<String, Object> existing = findByIdempotencyKey(userId, idempotencyKey);
        if (existing != null) {
            return existing;
        }

        Map<String, Object> plan = loadPlan(kind);
        long price = number(plan.get("price_frw"));
        int days = (int) number(plan.get("duration_days"));
        String tierName = String.valueOf(plan.get("tier") == null ? "PLUS" : plan.get("tier"));
        SubscriptionTier purchasedTier = SubscriptionTier.valueOf(tierName.toUpperCase());
        LocalDateTime now = LocalDateTime.now();

        List<Subscription> current = subscriptionRepository.findByUserIdOrderByCreatedAtDesc(userId);
        LocalDateTime paidUntil = current.stream()
                .filter(Subscription::isActive)
                .map(Subscription::getExpiresAt)
                .filter(exp -> exp != null && exp.isAfter(now))
                .max(LocalDateTime::compareTo)
                .orElse(null);
        SubscriptionTier currentTier = normalize(user.getSubscriptionTier());
        if (paidUntil != null && rank(currentTier) > rank(purchasedTier)) {
            throw new ApiException("Your " + currentTier + " plan is already active until "
                    + paidUntil + ". No purchase was made.", HttpStatus.BAD_REQUEST);
        }

        if (price > 0) {
            if (user.getWalletBalance() < price) {
                throw new ApiException("Insufficient wallet balance (" + user.getWalletBalance()
                        + " RWF). " + plan.get("name") + " costs " + price + " RWF.", HttpStatus.BAD_REQUEST);
            }
            user.setWalletBalance(user.getWalletBalance() - price);
            userRepository.save(user);
            WalletLedgerEntry entry = new WalletLedgerEntry(user, -price, user.getWalletBalance(),
                    WalletLedgerKind.REDEMPTION, "Portal plan: " + plan.get("name") + " (" + days + " days)");
            entry.setStatus(TransactionStatus.COMPLETED);
            walletLedgerRepository.save(entry);
        }

        for (Subscription sub : current) {
            if (sub.isActive()) {
                sub.setActive(false);
                subscriptionRepository.save(sub);
            }
        }

        Subscription subscription = new Subscription();
        subscription.setUserId(userId);
        subscription.setPlan(legacyPlan(purchasedTier));
        subscription.setPlanId(number(plan.get("id")));
        subscription.setKind(kind);
        subscription.setDurationDays(days);
        subscription.setActive(true);
        subscription.setExpiresAt((paidUntil != null ? paidUntil : now).plusDays(days));
        subscriptionRepository.save(subscription);

        if (rank(purchasedTier) > rank(currentTier)) {
            user.setSubscriptionTier(purchasedTier);
            userRepository.save(user);
        }

        String idem = normalizeIdempotencyKey(idempotencyKey);
        jdbc.update("""
                INSERT INTO payments (user_id, amount_frw, kind, status, provider,
                                      idempotency_key, subscription_id, plan_id, metadata)
                VALUES (?, ?, ?, 'completed', 'wallet', ?, ?, ?, ?::jsonb)
                """,
                userId, price, kind, idem, subscription.getId(), subscription.getPlanId(),
                "{\"source\":\"portal-plan-purchase\"}");

        if (price > 0) {
            rewardsCore.referrerPayingCredit(userId);
        }
        rewardsCore.recomputeBadges(userId);

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("subscriptionId", subscription.getId());
        out.put("planId", subscription.getPlanId());
        out.put("kind", kind);
        out.put("tier", user.getSubscriptionTier().name());
        out.put("durationDays", days);
        out.put("amountFrw", price);
        out.put("expiresAt", subscription.getExpiresAt());
        out.put("walletBalance", user.getWalletBalance());
        return out;
    }

    private Map<String, Object> findByIdempotencyKey(Long userId, String idempotencyKey) {
        String idem = normalizeIdempotencyKey(idempotencyKey);
        if (idem == null) {
            return null;
        }
        List<Map<String, Object>> rows = jdbc.queryForList("""
                SELECT p.subscription_id, p.plan_id, p.kind, p.amount_frw,
                       s.expires_at, s.duration_days
                FROM payments p
                LEFT JOIN subscriptions s ON s.id = p.subscription_id
                WHERE p.user_id = ? AND p.idempotency_key = ?
                """, userId, idem);
        if (rows.isEmpty()) {
            return null;
        }
        Map<String, Object> row = rows.get(0);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("subscriptionId", row.get("subscription_id"));
        out.put("planId", row.get("plan_id"));
        out.put("kind", row.get("kind"));
        out.put("amountFrw", row.get("amount_frw"));
        out.put("expiresAt", row.get("expires_at"));
        out.put("durationDays", row.get("duration_days"));
        out.put("idempotentReplay", true);
        return out;
    }

    private Map<String, Object> loadPlan(String kind) {
        List<Map<String, Object>> rows = jdbc.queryForList("""
                SELECT id, name, price_frw, duration_days, kind, tier
                FROM plans
                WHERE kind = ? AND is_active = TRUE
                """, kind);
        if (rows.isEmpty()) {
            throw new ApiException("That plan is not available", HttpStatus.NOT_FOUND);
        }
        return rows.get(0);
    }

    private String normalizeKind(String kind) {
        String value = kind == null ? "" : kind.trim().toLowerCase();
        if (!KINDS.contains(value)) {
            throw new ApiException("Choose a valid plan: daily, monthly or platinum", HttpStatus.BAD_REQUEST);
        }
        return value;
    }

    private String normalizeIdempotencyKey(String key) {
        if (key == null || key.isBlank()) {
            return null;
        }
        String trimmed = key.trim();
        return trimmed.length() > 120 ? trimmed.substring(0, 120) : trimmed;
    }

    private SubscriptionTier normalize(SubscriptionTier tier) {
        if (tier == null) {
            return SubscriptionTier.FREE;
        }
        return tier == SubscriptionTier.PREMIUM ? SubscriptionTier.PLATINUM : tier;
    }

    private int rank(SubscriptionTier tier) {
        return switch (normalize(tier)) {
            case FREE -> 0;
            case PLUS -> 1;
            case GOLD -> 2;
            case PLATINUM -> 3;
            default -> 0;
        };
    }

    private SubscriptionPlan legacyPlan(SubscriptionTier tier) {
        return switch (normalize(tier)) {
            case PLUS, GOLD -> SubscriptionPlan.PLUS;
            case PLATINUM -> SubscriptionPlan.PREMIUM;
            default -> SubscriptionPlan.FREE;
        };
    }

    private long number(Object value) {
        return value instanceof Number n ? n.longValue() : 0L;
    }
}
