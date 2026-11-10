package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.model.UserLike;
import com.roadnet.model.enums.NotificationType;
import com.roadnet.model.enums.SubscriptionTier;
import com.roadnet.repository.UserLikeRepository;
import com.roadnet.repository.UserRepository;
import com.roadnet.rewards.service.CardWalletService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Wallet-charged Likes. Every user gets a monthly free quota from their
 * subscription tier; likes past the quota atomically charge the wallet and are
 * recorded in the wallet ledger. Insufficient balance rejects with HTTP 402 so
 * the UI can prompt a top-up.
 */
@Service
public class LikeService {

    private final UserRepository userRepository;
    private final UserLikeRepository likeRepository;
    private final LikeConfigService config;
    private final CardWalletService wallet;
    private final NotificationService notifications;
    private final AccessFormulaService accessFormula;
    private final TickService ticks;

    public LikeService(UserRepository userRepository,
                       UserLikeRepository likeRepository,
                       LikeConfigService config,
                       CardWalletService wallet,
                       NotificationService notifications,
                       AccessFormulaService accessFormula,
                       TickService ticks) {
        this.userRepository = userRepository;
        this.likeRepository = likeRepository;
        this.config = config;
        this.wallet = wallet;
        this.notifications = notifications;
        this.accessFormula = accessFormula;
        this.ticks = ticks;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> status(Long userId) {
        User user = require(userId);
        SubscriptionTier tier = accessFormula.normalize(user.getSubscriptionTier());
        int quota = config.monthlyFree(tier);
        long used = usedThisMonth(userId);
        long balance = user.getWalletBalance();
        return policy(tier, quota, used, balance, config.price());
    }

    @Transactional
    public Map<String, Object> like(Long likerId, Long likedId) {
        if (likedId == null || likedId.equals(likerId)) {
            throw new ApiException("You cannot like your own profile", HttpStatus.BAD_REQUEST);
        }
        User target = userRepository.findById(likedId)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
        if (!target.isProfileCompleted()) {
            throw new ApiException("This profile cannot be liked yet", HttpStatus.BAD_REQUEST);
        }

        User liker = require(likerId);
        boolean already = likeRepository.existsByLikerIdAndLikedId(likerId, likedId);

        SubscriptionTier tier = accessFormula.normalize(liker.getSubscriptionTier());
        int quota = config.monthlyFree(tier);
        long used = usedThisMonth(likerId);
        int price = config.price();
        long balance = liker.getWalletBalance();

        if (already) {
            return policy(tier, quota, used, balance, price);
        }

        boolean paid = false;
        if (!unlimited(quota) && used >= quota) {
            if (balance < price) {
                throw new ApiException(
                        "Your free Likes are used up (quota was " + quota + "/month for your plan). "
                                + "Top up your wallet to keep liking — " + price + " RWF per like.",
                        HttpStatus.PAYMENT_REQUIRED);
            }
            balance = wallet.charge(likerId, price,
                    "Like sent to " + target.getDisplayName() + " (" + price + " RWF)");
            paid = true;
        }

        UserLike savedLike = likeRepository.save(new UserLike(likerId, likedId, paid));
        ticks.record(likerId, likedId, "LIKE", "LIKE", savedLike.getId());
        // referenceId stays the like id (unique, so "once" semantics work), but the
        // action URL points at the liker's public profile, not at a like row.
        notifications.createNotification(likedId, NotificationType.PROFILE_LIKED,
                "New like",
                liker.getDisplayName() + " liked your profile.",
                savedLike.getId(),
                NotificationAction.member(likerId));

        Map<String, Object> out = policy(tier, quota, used + 1, balance, price);
        out.put("liked", true);
        out.put("already", false);
        out.put("paid", paid);
        return out;
    }

    private long usedThisMonth(Long userId) {
        LocalDateTime from = LocalDateTime.of(LocalDate.now().withDayOfMonth(1), LocalTime.MIDNIGHT);
        return likeRepository.countByLikerIdAndCreatedAtBetween(userId, from, LocalDateTime.now());
    }

    private boolean unlimited(int quota) {
        return quota == 0;
    }

    private Map<String, Object> policy(SubscriptionTier tier, int quota, long used, long balance, int price) {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("tier", tier.name());
        out.put("unlimited", unlimited(quota));
        out.put("price", price);
        out.put("monthlyQuota", quota);
        out.put("usedThisMonth", used);
        out.put("remaining", unlimited(quota) ? -1 : Math.max(0, quota - used));
        out.put("balance", balance);
        return out;
    }

    private User require(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
    }
}