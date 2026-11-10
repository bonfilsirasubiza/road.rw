package com.roadnet.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Wealth level derived from the member's wallet balance.
 *
 * <p>Rules (thresholds are editable in Super Admin settings):
 * <ul>
 *   <li>Level 1: 70,000 – 89,999 FRW</li>
 *   <li>Level 2: 90,000 – 120,000 FRW (inclusive)</li>
 *   <li>Level 3: more than 120,000 FRW</li>
 * </ul>
 * Below 70,000 there is no badge. The exact balance is never returned to
 * another member; only this level (and its meaning) is ever exposed.
 */
@Service
public class WealthLevelService {

    private final JdbcTemplate jdbc;
    private final PortalSettingsService settings;

    public WealthLevelService(JdbcTemplate jdbc, PortalSettingsService settings) {
        this.jdbc = jdbc;
        this.settings = settings;
    }

    public int levelForBalance(long balance) {
        long l1Lower = settings.getLong("wealth_level_1_lower", 70_000);
        long l1Upper = settings.getLong("wealth_level_1_upper", 89_999);
        long l2Lower = settings.getLong("wealth_level_2_lower", 90_000);
        long l2Upper = settings.getLong("wealth_level_2_upper", 120_000);
        long l3Lower = settings.getLong("wealth_level_3_lower", 120_001);

        if (balance >= l3Lower) return 3;
        if (balance >= l2Lower && balance <= l2Upper) return 2;
        if (balance >= l1Lower && balance <= l1Upper) return 1;
        return 0;
    }

    public int levelForUser(Long userId) {
        if (userId == null) return 0;
        try {
            Long balance = jdbc.queryForObject(
                    "SELECT wallet_balance FROM users WHERE id = ?", Long.class, userId);
            return levelForBalance(balance == null ? 0 : balance);
        } catch (Exception ex) {
            return 0;
        }
    }

    /** Level + human meaning. Never carries the balance itself. */
    public Map<String, Object> badgeFor(Long userId) {
        int level = levelForUser(userId);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("level", level);
        if (level <= 0) {
            out.put("label", null);
            out.put("meaning", null);
            return out;
        }
        out.put("label", "Wealth level " + level);
        out.put("icon", "leaf");
        out.put("meaning", switch (level) {
            case 1 -> "A steady, growing member of the community.";
            case 2 -> "Established and generous with their support.";
            default -> "Among the most established members on ROAD.rw.";
        });
        return out;
    }

    public Map<String, Object> thresholds() {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("level1", Map.of(
                "lower", settings.getLong("wealth_level_1_lower", 70_000),
                "upper", settings.getLong("wealth_level_1_upper", 89_999)));
        out.put("level2", Map.of(
                "lower", settings.getLong("wealth_level_2_lower", 90_000),
                "upper", settings.getLong("wealth_level_2_upper", 120_000)));
        out.put("level3", Map.of(
                "lower", settings.getLong("wealth_level_3_lower", 120_001)));
        return out;
    }
}
