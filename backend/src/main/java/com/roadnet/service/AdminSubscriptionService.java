package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.SubscriptionPlan;
import com.roadnet.model.User;
import com.roadnet.model.UserSubscription;
import com.roadnet.model.enums.SubscriptionPlanTier;
import com.roadnet.model.enums.SubscriptionTier;
import com.roadnet.model.enums.UserSubscriptionStatus;
import com.roadnet.repository.SubscriptionPlanRepository;
import com.roadnet.repository.UserRepository;
import com.roadnet.repository.UserSubscriptionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class AdminSubscriptionService {

    private final SubscriptionPlanRepository planRepository;
    private final UserSubscriptionRepository userSubscriptionRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;
    private final com.roadnet.rewards.service.RewardsCoreService rewardsCore;

    public AdminSubscriptionService(SubscriptionPlanRepository planRepository,
                                    UserSubscriptionRepository userSubscriptionRepository,
                                    UserRepository userRepository,
                                    AuditService auditService,
                                    com.roadnet.rewards.service.RewardsCoreService rewardsCore) {
        this.planRepository = planRepository;
        this.userSubscriptionRepository = userSubscriptionRepository;
        this.userRepository = userRepository;
        this.auditService = auditService;
        this.rewardsCore = rewardsCore;
    }

    public List<SubscriptionPlan> listPlans() {
        return planRepository.findAll();
    }

    public SubscriptionPlan createPlan(Long adminUserId, SubscriptionPlan plan, String ipAddress) {
        if (plan.getName() == null || plan.getName().isBlank() || plan.getTier() == null) {
            throw new ApiException("Plan requires a name and tier", HttpStatus.BAD_REQUEST);
        }
        SubscriptionPlan saved = planRepository.save(plan);
        auditService.record(adminUserId, "PLAN_CREATED", "SubscriptionPlan",
                String.valueOf(saved.getId()), null, saved, ipAddress);
        return saved;
    }

    public SubscriptionPlan updatePlan(Long adminUserId, Long planId, SubscriptionPlan plan, String ipAddress) {
        SubscriptionPlan existing = planRepository.findById(planId)
                .orElseThrow(() -> new ApiException("Plan not found: " + planId, HttpStatus.NOT_FOUND));
        SubscriptionPlan before = new SubscriptionPlan();
        before.setId(existing.getId());
        before.setTier(existing.getTier());
        before.setName(existing.getName());
        before.setFeatureFlags(existing.getFeatureFlags());
        before.setPrice(existing.getPrice());
        before.setActive(existing.getActive());

        if (plan.getTier() != null) existing.setTier(plan.getTier());
        if (plan.getName() != null && !plan.getName().isBlank()) existing.setName(plan.getName());
        if (plan.getFeatureFlags() != null) existing.setFeatureFlags(plan.getFeatureFlags());
        if (plan.getPrice() != null && !plan.getPrice().equals(existing.getPrice())) existing.setPrice(plan.getPrice());
        if (plan.getActive() != null && !plan.getActive().equals(existing.getActive())) existing.setActive(plan.getActive());
        SubscriptionPlan saved = planRepository.save(existing);
        auditService.record(adminUserId, "PLAN_UPDATED", "SubscriptionPlan",
                String.valueOf(saved.getId()), before, saved, ipAddress);
        return saved;
    }

    public Map<String, Object> listUserSubscriptions(String tier, String status,
                                                     String renewalFrom, String renewalTo,
                                                     int page, int size) {
        List<UserSubscription> subscriptions = userSubscriptionRepository.findAllByOrderByStartedAtDesc();

        if (status != null && !status.isBlank()) {
            UserSubscriptionStatus subStatus;
            try {
                subStatus = UserSubscriptionStatus.valueOf(status.trim().toUpperCase());
            } catch (IllegalArgumentException e) {
                throw new ApiException("Unknown subscription status: " + status, HttpStatus.BAD_REQUEST);
            }
            subscriptions = subscriptions.stream()
                    .filter(s -> s.getStatus() == subStatus).collect(Collectors.toList());
        }

        if (tier != null && !tier.isBlank()) {
            SubscriptionPlanTier planTier;
            try {
                planTier = SubscriptionPlanTier.valueOf(tier.trim().toUpperCase());
            } catch (IllegalArgumentException e) {
                throw new ApiException("Unknown plan tier: " + tier, HttpStatus.BAD_REQUEST);
            }
            List<Long> planIds = planRepository.findAll().stream()
                    .filter(p -> p.getTier() == planTier)
                    .map(SubscriptionPlan::getId).collect(Collectors.toList());
            subscriptions = subscriptions.stream()
                    .filter(s -> planIds.contains(s.getPlanId())).collect(Collectors.toList());
        }

        LocalDate from = renewalFrom == null || renewalFrom.isBlank() ? null : LocalDate.parse(renewalFrom.trim());
        LocalDate to = renewalTo == null || renewalTo.isBlank() ? null : LocalDate.parse(renewalTo.trim());
        if (from != null || to != null) {
            subscriptions = subscriptions.stream().filter(s -> {
                if (s.getRenewsAt() == null) {
                    return false;
                }
                LocalDate renews = s.getRenewsAt().toLocalDate();
                boolean afterFrom = from == null || !renews.isBefore(from);
                boolean beforeTo = to == null || !renews.isAfter(to);
                return afterFrom && beforeTo;
            }).collect(Collectors.toList());
        }

        List<Map<String, Object>> items = new ArrayList<>();
        for (UserSubscription s : subscriptions) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", s.getId());
            row.put("userId", s.getUserId());
            row.put("planId", s.getPlanId());
            row.put("status", s.getStatus().name());
            row.put("startedAt", s.getStartedAt() == null ? null : s.getStartedAt().toString());
            row.put("renewsAt", s.getRenewsAt() == null ? null : s.getRenewsAt().toString());
            row.put("source", s.getSource());
            planRepository.findById(s.getPlanId()).ifPresent(p -> {
                row.put("planName", p.getName());
                row.put("tier", p.getTier().name());
            });
            userRepository.findById(s.getUserId()).ifPresent(u -> row.put("userDisplayName", u.getDisplayName()));
            items.add(row);
        }

        int safeSize = Math.min(Math.max(size, 1), 100);
        int safePage = Math.max(page, 0);
        int fromIndex = Math.min(safePage * safeSize, items.size());
        int toIndex = Math.min(fromIndex + safeSize, items.size());
        List<Map<String, Object>> pageItems = items.isEmpty() ? List.of()
                : new ArrayList<>(items.subList(fromIndex, toIndex));

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("items", pageItems);
        response.put("total", items.size());
        response.put("page", safePage);
        response.put("size", safeSize);
        return response;
    }

    public Map<String, String> overrideSubscription(Long adminUserId, Long userId, Long planId,
                                                    String reason, String ipAddress) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException("User not found: " + userId, HttpStatus.NOT_FOUND));
        SubscriptionPlan plan = planRepository.findById(planId)
                .orElseThrow(() -> new ApiException("Plan not found: " + planId, HttpStatus.NOT_FOUND));

        UserSubscription subscription = userSubscriptionRepository
                .findByUserIdOrderByStartedAtDesc(userId).stream()
                .filter(s -> s.getStatus() == UserSubscriptionStatus.ACTIVE)
                .findFirst().orElseGet(() -> {
                    UserSubscription created = new UserSubscription();
                    created.setUserId(userId);
                    created.setStatus(UserSubscriptionStatus.ACTIVE);
                    created.setStartedAt(LocalDateTime.now());
                    return created;
                });
        subscription.setPlanId(planId);
        subscription.setRenewsAt(LocalDateTime.now().plusDays(30));
        subscription.setSource("ADMIN_OVERRIDE");
        UserSubscription saved = userSubscriptionRepository.save(subscription);

        user.setSubscriptionTier(SubscriptionTier.valueOf(plan.getTier().name()));
        userRepository.save(user);

        if (plan.getTier() != null && plan.getTier() != SubscriptionPlanTier.FREE) {
            rewardsCore.referrerPayingCredit(userId);
        }

        auditService.record(adminUserId, "SUBSCRIPTION_OVERRIDE", "UserSubscription",
                String.valueOf(saved.getId()),
                Map.of("userId", userId, "reason", reason == null ? "" : reason),
                Map.of("planId", planId, "tier", plan.getTier().name()), ipAddress);

        Map<String, String> response = new LinkedHashMap<>();
        response.put("message", "Subscription overridden for user " + userId);
        return response;
    }

    public Map<String, Object> getAnalytics() {
        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (UserSubscriptionStatus status : UserSubscriptionStatus.values()) {
            byStatus.put(status.name(), userSubscriptionRepository.countByStatus(status));
        }

        List<UserSubscription> all = userSubscriptionRepository.findAll();
        Map<String, Long> activeByTier = new LinkedHashMap<>();
        Map<Long, SubscriptionPlan> plansById = planRepository.findAll().stream()
                .collect(Collectors.toMap(SubscriptionPlan::getId, p -> p));
        for (UserSubscription s : all) {
            if (s.getStatus() != UserSubscriptionStatus.ACTIVE) {
                continue;
            }
            SubscriptionPlan plan = plansById.get(s.getPlanId());
            if (plan != null) {
                String tier = plan.getTier().name();
                activeByTier.merge(tier, 1L, Long::sum);
            }
        }

        Map<String, Object> analytics = new LinkedHashMap<>();
        analytics.put("byStatus", byStatus);
        analytics.put("activeByTier", activeByTier.isEmpty() ? Map.of() : activeByTier);
        analytics.put("totalSubscriptions", all.size());
        analytics.put("activeSubscriptions", userSubscriptionRepository.countByStatus(UserSubscriptionStatus.ACTIVE));
        return analytics;
    }
}