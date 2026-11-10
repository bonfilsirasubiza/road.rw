package com.roadnet.config;

import com.roadnet.model.SubscriptionPlan;
import com.roadnet.model.enums.SubscriptionPlanTier;
import com.roadnet.repository.SubscriptionPlanRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * Seeds the four subscription plans of the Access Formula (ROAD-NET-STRATEGY-DOC §11/§15):
 * Road Free / Road Plus / Road Gold / Road Platinum, with their feature-flag matrix.
 */
@Component
@Order(55)
public class SubscriptionPlansSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(SubscriptionPlansSeeder.class);

    private final SubscriptionPlanRepository planRepository;

    public SubscriptionPlansSeeder(SubscriptionPlanRepository planRepository) {
        this.planRepository = planRepository;
    }

    @Override
    public void run(String... args) {
        ensure("Road Free", SubscriptionPlanTier.FREE, 0, """
                {"basicMatching":true,"unlimitedLikes":false,"dailyLikeLimit":10,"boosts":"Limited",
                 "premiumEvents":false,"vipExperiences":true,"priorityVisibility":"Earn through Status",
                 "premiumCards":false,"rewinds":false,"passport":false,"picturesVideo":false,
                 "generousWealthBadges":false}""");
        ensure("Road Plus", SubscriptionPlanTier.PLUS, 15_000, """
                {"basicMatching":true,"unlimitedLikes":true,"boosts":"More",
                 "premiumEvents":"Status-dependent","vipExperiences":true,"priorityVisibility":"+",
                 "premiumCards":true,"rewinds":true,"passport":true,"picturesVideo":true,
                 "generousWealthBadges":false}""");
        ensure("Road Gold", SubscriptionPlanTier.GOLD, 40_000, """
                {"basicMatching":true,"unlimitedLikes":true,"boosts":"More + Status bonus",
                 "premiumEvents":true,"vipExperiences":true,"priorityVisibility":"++",
                 "premiumCards":true,"rewinds":true,"passport":true,"picturesVideo":true,
                 "generousWealthBadges":true}""");
        ensure("Road Platinum", SubscriptionPlanTier.PLATINUM, 90_000, """
                {"basicMatching":true,"unlimitedLikes":true,"boosts":"Maximum",
                 "premiumEvents":true,"vipExperiences":true,"priorityVisibility":"+++",
                 "premiumCards":true,"rewinds":true,"passport":true,"picturesVideo":true,
                 "generousWealthBadges":true}""");
        log.info("SubscriptionPlansSeeder: {} active plans", planRepository.count());
    }

    private void ensure(String name, SubscriptionPlanTier tier, double price, String featureFlags) {
        if (planRepository.findByTier(tier).isPresent()) {
            return;
        }
        SubscriptionPlan p = new SubscriptionPlan();
        p.setName(name);
        p.setTier(tier);
        p.setPrice(price);
        p.setFeatureFlags(featureFlags);
        p.setActive(true);
        planRepository.save(p);
    }
}