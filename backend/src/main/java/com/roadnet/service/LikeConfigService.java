package com.roadnet.service;

import com.roadnet.model.enums.SubscriptionTier;
import com.roadnet.repository.SecuritySettingRepository;
import org.springframework.stereotype.Service;

import java.util.Map;

/**
 * Wallet-charged Likes policy (STRATEGY §15 "Unlimited likes" / monetisation).
 * Price and per-tier monthly free quotas are stored in the key/value settings
 * store so an admin can change them without a redeploy.
 */
@Service
public class LikeConfigService {

    public static final String KEY_PRICE = "LIKE_PRICE";
    public static final String KEY_FREE_FREE = "LIKE_FREE_FREE";
    public static final String KEY_FREE_PLUS = "LIKE_FREE_PLUS";
    public static final String KEY_FREE_GOLD = "LIKE_FREE_GOLD";
    public static final String KEY_FREE_PLATINUM = "LIKE_FREE_PLATINUM";

    /** RWF charged per like once the free monthly quota is used up. */
    private static final int DEFAULT_PRICE = 500;

    /** Monthly free likes per tier. 0 = unlimited. */
    private static final Map<SubscriptionTier, Integer> DEFAULT_FREE = Map.of(
            SubscriptionTier.FREE, 10,
            SubscriptionTier.PLUS, 100,
            SubscriptionTier.GOLD, 500,
            SubscriptionTier.PLATINUM, 0
    );

    private final SecuritySettingRepository settings;

    public LikeConfigService(SecuritySettingRepository settings) {
        this.settings = settings;
    }

    public int price() {
        return intSetting(KEY_PRICE, DEFAULT_PRICE);
    }

    /** Monthly free like quota for a tier. 0 means unlimited. */
    public int monthlyFree(SubscriptionTier tier) {
        String key = likeFreeKey(tier);
        if (tier == null || key == null) {
            return DEFAULT_FREE.getOrDefault(SubscriptionTier.FREE, 10);
        }
        Integer def = DEFAULT_FREE.getOrDefault(tier, 10);
        return intSetting(key, def);
    }

    public String likeFreeKey(SubscriptionTier tier) {
        if (tier == null) {
            return null;
        }
        switch (tier) {
            case FREE: return KEY_FREE_FREE;
            case PLUS: return KEY_FREE_PLUS;
            case GOLD: return KEY_FREE_GOLD;
            case PLATINUM:
            case PREMIUM: return KEY_FREE_PLATINUM;
            default: return null;
        }
    }

    private int intSetting(String key, int fallback) {
        try {
            return settings.findByKey(key)
                    .map(s -> Integer.parseInt(s.getValue().trim()))
                    .orElse(fallback);
        } catch (Exception e) {
            return fallback;
        }
    }
}