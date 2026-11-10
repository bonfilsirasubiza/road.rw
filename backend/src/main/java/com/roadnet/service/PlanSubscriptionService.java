package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.SubscriptionPlan;
import com.roadnet.model.User;
import com.roadnet.model.UserSubscription;
import com.roadnet.model.enums.SubscriptionPlanTier;
import com.roadnet.model.enums.SubscriptionTier;
import com.roadnet.model.enums.TransactionStatus;
import com.roadnet.model.enums.UserSubscriptionStatus;
import com.roadnet.repository.SubscriptionPlanRepository;
import com.roadnet.repository.UserRepository;
import com.roadnet.repository.UserSubscriptionRepository;
import com.roadnet.rewards.model.WalletLedgerEntry;
import com.roadnet.rewards.model.WalletLedgerKind;
import com.roadnet.rewards.repository.WalletLedgerEntryRepository;
import com.roadnet.rewards.service.RewardsCoreService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Self-serve subscriptions purchased with the Road Wallet (ROAD-NET-STRATEGY-DOC §11/§15).
 * A purchase also honours the quality-referral pipeline (§10): the referrer earns +50.
 */
@Service
public class PlanSubscriptionService {

    private final SubscriptionPlanRepository planRepository;
    private final UserRepository userRepository;
    private final UserSubscriptionRepository userSubscriptionRepository;
    private final WalletLedgerEntryRepository walletLedgerRepository;
    private final RewardsCoreService rewardsCore;
    private final AccessFormulaService accessFormula;
    private final SubscriptionServiceCatalog serviceCatalog;

    public PlanSubscriptionService(SubscriptionPlanRepository planRepository,
                                   UserRepository userRepository,
                                   UserSubscriptionRepository userSubscriptionRepository,
                                   WalletLedgerEntryRepository walletLedgerRepository,
                                   RewardsCoreService rewardsCore,
                                   AccessFormulaService accessFormula,
                                   SubscriptionServiceCatalog serviceCatalog) {
        this.planRepository = planRepository;
        this.userRepository = userRepository;
        this.userSubscriptionRepository = userSubscriptionRepository;
        this.walletLedgerRepository = walletLedgerRepository;
        this.rewardsCore = rewardsCore;
        this.accessFormula = accessFormula;
        this.serviceCatalog = serviceCatalog;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> plans() {
        List<Map<String, Object>> rows = new ArrayList<>();
        for (SubscriptionPlan p : planRepository.findAllByActiveTrue()) {
            Map<String, Object> r = new LinkedHashMap<>();
            r.put("id", p.getId());
            r.put("tier", p.getTier().name());
            r.put("name", p.getName());
            r.put("price", p.getPrice());
            r.put("featureFlags", p.getFeatureFlags());
            List<String> services = serviceCatalog.forTier(tierToSubscription(p.getTier()));
            r.put("services", services);
            r.put("serviceCount", services.size());
            rows.add(r);
        }
        return rows;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> current(Long userId) {
        User u = requireUser(userId);
        SubscriptionTier t = accessFormula.normalize(u.getSubscriptionTier());
        return Map.of(
                "plan", t.name(),
                "tier", t.name(),
                "statusLevel", com.roadnet.rewards.model.RoadStatus.forPoints(u.getPointsBalance()).name());
    }

    @Transactional
    public Map<String, Object> purchase(Long userId, String planName) {
        SubscriptionPlanTier tier = parseTier(planName);
        if (accessFormula.normalize(tierToSubscription(tier)) == null) {
            throw new ApiException("Unknown plan: " + planName, HttpStatus.BAD_REQUEST);
        }
        SubscriptionPlan plan = planRepository.findByTier(tier)
                .orElseThrow(() -> new ApiException("Plan not available: " + tier, HttpStatus.NOT_FOUND));
        long price = Math.round(plan.getPrice());
        User user = requireUser(userId);

        if (price > 0) {
            if (user.getWalletBalance() < price) {
                throw new ApiException("Insufficient wallet balance (" + user.getWalletBalance()
                        + " RWF). " + plan.getName() + " costs " + price + " RWF.", HttpStatus.BAD_REQUEST);
            }
            user.setWalletBalance(user.getWalletBalance() - price);
            userRepository.save(user);
            WalletLedgerEntry e = new WalletLedgerEntry(user, -price, user.getWalletBalance(),
                    WalletLedgerKind.REDEMPTION, "Subscription: " + plan.getName() + " (30 days)");
            e.setStatus(TransactionStatus.COMPLETED);
            walletLedgerRepository.save(e);
        }

        SubscriptionTier normalized = accessFormula.normalize(tierToSubscription(tier));
        user.setSubscriptionTier(normalized);
        userRepository.save(user);

        UserSubscription sub = userSubscriptionRepository.findByUserIdOrderByStartedAtDesc(userId).stream()
                .filter(s -> s.getStatus() == UserSubscriptionStatus.ACTIVE)
                .findFirst().orElseGet(() -> {
                    UserSubscription ns = new UserSubscription();
                    ns.setUserId(userId);
                    ns.setStatus(UserSubscriptionStatus.ACTIVE);
                    ns.setStartedAt(LocalDateTime.now());
                    return ns;
                });
        sub.setPlanId(plan.getId());
        sub.setRenewsAt(LocalDateTime.now().plusDays(30));
        sub.setSource("SELF_SERVE_WALLET");
        userSubscriptionRepository.save(sub);

        if (price > 0) {
            rewardsCore.referrerPayingCredit(userId);
        }
        rewardsCore.recomputeBadges(userId);
        return accessFormula.access(userId);
    }

    private SubscriptionTier tierToSubscription(SubscriptionPlanTier tier) {
        if (tier == null) return SubscriptionTier.FREE;
        return SubscriptionTier.valueOf(tier.name().equals("PREMIUM") ? "PLATINUM" : tier.name());
    }

    private SubscriptionPlanTier parseTier(String planName) {
        if (planName == null || planName.isBlank()) {
            throw new ApiException("Plan name is required", HttpStatus.BAD_REQUEST);
        }
        try {
            SubscriptionPlanTier t = SubscriptionPlanTier.valueOf(planName.trim().toUpperCase());
            if (t == SubscriptionPlanTier.PREMIUM) {
                return SubscriptionPlanTier.PLATINUM;
            }
            return t;
        } catch (IllegalArgumentException e) {
            throw new ApiException("Unknown plan: " + planName, HttpStatus.BAD_REQUEST);
        }
    }

    private User requireUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
    }
}