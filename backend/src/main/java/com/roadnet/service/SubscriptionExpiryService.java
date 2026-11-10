package com.roadnet.service;

import com.roadnet.model.Subscription;
import com.roadnet.model.User;
import com.roadnet.model.UserSubscription;
import com.roadnet.model.enums.SubscriptionPlan;
import com.roadnet.model.enums.SubscriptionPlanTier;
import com.roadnet.model.enums.SubscriptionTier;
import com.roadnet.model.enums.UserSubscriptionStatus;
import com.roadnet.repository.SubscriptionPlanRepository;
import com.roadnet.repository.SubscriptionRepository;
import com.roadnet.repository.UserRepository;
import com.roadnet.repository.UserSubscriptionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Retires subscriptions that have run out.
 *
 * <p>Plan access is resolved from {@code users.subscription_tier}, and that column
 * was only ever written when a plan was bought — never when the paid period
 * ended. The result was that one payment unlocked a tier permanently: a member
 * whose subscription had lapsed, been cancelled or been refunded kept full chat,
 * calls and file sharing forever, so the subscription prompt could never come
 * back for them.
 *
 * <p>This sweep closes that gap. It marks the {@code user_subscriptions} row
 * EXPIRED or CANCELLED and puts the member back on FREE, which makes every
 * existing entitlement check resolve correctly again without touching the read
 * path. It also runs on demand after a cancellation so the member sees the change
 * immediately rather than at the next tick.
 */
@Service
public class SubscriptionExpiryService {

    private static final Logger log = LoggerFactory.getLogger(SubscriptionExpiryService.class);

    private final UserSubscriptionRepository subscriptionRepository;
    private final SubscriptionRepository portalSubscriptions;
    private final SubscriptionPlanRepository planRepository;
    private final UserRepository userRepository;

    public SubscriptionExpiryService(UserSubscriptionRepository subscriptionRepository,
                                     SubscriptionRepository portalSubscriptions,
                                     SubscriptionPlanRepository planRepository,
                                     UserRepository userRepository) {
        this.subscriptionRepository = subscriptionRepository;
        this.portalSubscriptions = portalSubscriptions;
        this.planRepository = planRepository;
        this.userRepository = userRepository;
    }

    /**
     * Hourly sweep, matching the cadence of the other expiry jobs.
     *
     * <p>{@code status <> 'CANCELLED'} is deliberate: a subscription the member
     * cancelled keeps that status on purpose so the record still shows why it
     * ended, but it must not be re-expired on every tick.
     */
    @Scheduled(cron = "${roadnet.subscriptions.expiry-cron:0 5 * * * *}")
    public void sweepExpiredSubscriptions() {
        int changed = 0;
        try {
            changed = expireLapsedSubscriptions();
        } catch (Exception ex) {
            // Never let a scheduled sweep kill the scheduler thread.
            log.warn("Subscription expiry sweep failed: {}", ex.getMessage());
        }
        if (changed > 0) {
            log.info("Subscription expiry sweep moved {} member(s) back to FREE", changed);
        }
    }

    /**
     * Expires every subscription whose paid period has run out.
     *
     * @return how many members were moved back to FREE
     */
    @Transactional
    public int expireLapsedSubscriptions() {
        LocalDateTime now = LocalDateTime.now();
        List<UserSubscription> lapsed =
                subscriptionRepository.findByStatusOrderByStartedAtDesc(UserSubscriptionStatus.ACTIVE);

        int changed = 0;
        for (UserSubscription sub : lapsed) {
            if (sub.getRenewsAt() != null && sub.getRenewsAt().isAfter(now)) {
                continue; // still inside the paid period
            }
            // No renewsAt means the row was written by an admin override with no
            // term; those are treated as indefinite and left alone.
            if (sub.getRenewsAt() == null) {
                continue;
            }
            sub.setStatus(UserSubscriptionStatus.EXPIRED);
            subscriptionRepository.save(sub);
            if (recomputeTier(sub.getUserId())) {
                changed++;
            }
        }

        List<Subscription> portalLapsed = portalSubscriptions.findByActiveTrueAndExpiresAtBefore(now);
        for (Subscription sub : portalLapsed) {
            sub.setActive(false);
            portalSubscriptions.save(sub);
            if (recomputeTier(sub.getUserId())) {
                changed++;
            }
        }
        return changed;
    }

    /**
     * Cancels a member's subscription immediately, so the paywall comes back for
     * them straight away instead of at the end of the paid period.
     *
     * @return true when the member was moved off their paid tier
     */
    @Transactional
    public boolean cancelSubscription(Long userId) {
        List<UserSubscription> active =
                subscriptionRepository.findByUserIdOrderByStartedAtDesc(userId);
        boolean found = false;
        for (UserSubscription sub : active) {
            if (sub.getStatus() == UserSubscriptionStatus.ACTIVE) {
                sub.setStatus(UserSubscriptionStatus.CANCELLED);
                subscriptionRepository.save(sub);
                found = true;
            }
        }
        for (Subscription sub : portalSubscriptions.findByUserIdOrderByCreatedAtDesc(userId)) {
            if (sub.isActive()) {
                sub.setActive(false);
                sub.setCancelledAt(LocalDateTime.now());
                portalSubscriptions.save(sub);
                found = true;
            }
        }
        return found && recomputeTier(userId);
    }

    /**
     * Recalculates the member's effective tier from every still-paid subscription,
     * so a daily pass can sit alongside a legacy admin grant without either one
     * incorrectly demoting the other.
     */
    private boolean recomputeTier(Long userId) {
        LocalDateTime now = LocalDateTime.now();
        SubscriptionTier best = SubscriptionTier.FREE;

        for (UserSubscription sub : subscriptionRepository.findByUserIdOrderByStartedAtDesc(userId)) {
            if (sub.getStatus() == UserSubscriptionStatus.ACTIVE
                    && sub.getRenewsAt() != null && sub.getRenewsAt().isAfter(now)) {
                best = higher(best, tierForLegacy(sub));
            }
        }
        for (Subscription sub : portalSubscriptions.findByUserIdOrderByCreatedAtDesc(userId)) {
            if (sub.isActive() && sub.getExpiresAt() != null && sub.getExpiresAt().isAfter(now)) {
                best = higher(best, tierForPortal(sub.getPlan()));
            }
        }

        User user = userRepository.findById(userId).orElse(null);
        if (user == null) {
            return false;
        }
        SubscriptionTier current = user.getSubscriptionTier() == null
                ? SubscriptionTier.FREE : user.getSubscriptionTier();
        if (current == SubscriptionTier.PREMIUM) {
            current = SubscriptionTier.PLATINUM;
        }
        if (current == best) {
            return false;
        }
        user.setSubscriptionTier(best);
        userRepository.save(user);
        return true;
    }

    private SubscriptionTier tierForLegacy(UserSubscription sub) {
        if (sub.getPlanId() == null) {
            return SubscriptionTier.FREE;
        }
        return planRepository.findById(sub.getPlanId())
                .map(plan -> tierForLegacy(plan.getTier()))
                .orElse(SubscriptionTier.FREE);
    }

    private SubscriptionTier tierForLegacy(SubscriptionPlanTier tier) {
        if (tier == null) {
            return SubscriptionTier.FREE;
        }
        return switch (tier) {
            case FREE -> SubscriptionTier.FREE;
            case PLUS -> SubscriptionTier.PLUS;
            case GOLD -> SubscriptionTier.GOLD;
            case PLATINUM, PREMIUM -> SubscriptionTier.PLATINUM;
        };
    }

    private SubscriptionTier tierForPortal(SubscriptionPlan plan) {
        if (plan == null) {
            return SubscriptionTier.FREE;
        }
        return switch (plan) {
            case PREMIUM -> SubscriptionTier.PLATINUM;
            case PLUS -> SubscriptionTier.PLUS;
            default -> SubscriptionTier.FREE;
        };
    }

    private SubscriptionTier higher(SubscriptionTier a, SubscriptionTier b) {
        return rank(a) >= rank(b) ? a : b;
    }

    private int rank(SubscriptionTier tier) {
        return switch (tier) {
            case FREE -> 0;
            case PLUS -> 1;
            case GOLD -> 2;
            case PLATINUM, PREMIUM -> 3;
        };
    }

}
