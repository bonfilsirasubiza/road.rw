package com.roadnet.controller;

import com.roadnet.exception.ApiException;
import com.roadnet.model.SubscriptionPlan;
import com.roadnet.model.User;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.AdminSubscriptionService;
import com.roadnet.service.SubscriptionExpiryService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/subscriptions")
@PreAuthorize("hasAnyRole('SUPER_ADMIN','FINANCE_ADMIN')")
public class AdminSubscriptionController {

    private final AdminSubscriptionService subscriptionService;
    private final SubscriptionExpiryService expiryService;

    public AdminSubscriptionController(AdminSubscriptionService subscriptionService,
                                      SubscriptionExpiryService expiryService) {
        this.subscriptionService = subscriptionService;
        this.expiryService = expiryService;
    }

    @GetMapping("/plans")
    public ResponseEntity<List<SubscriptionPlan>> listPlans() {
        return ResponseEntity.ok(subscriptionService.listPlans());
    }

    @PostMapping("/plans")
    public ResponseEntity<SubscriptionPlan> createPlan(@RequestBody SubscriptionPlan plan, HttpServletRequest http) {
        return ResponseEntity.ok(subscriptionService.createPlan(currentAdminId(), plan, http.getRemoteAddr()));
    }

    @PutMapping("/plans/{id}")
    public ResponseEntity<SubscriptionPlan> updatePlan(
            @PathVariable Long id, @RequestBody SubscriptionPlan plan, HttpServletRequest http) {
        return ResponseEntity.ok(subscriptionService.updatePlan(currentAdminId(), id, plan, http.getRemoteAddr()));
    }

    @GetMapping("/users")
    public ResponseEntity<Map<String, Object>> listUserSubscriptions(
            @RequestParam(required = false) String tier,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String renewalFrom,
            @RequestParam(required = false) String renewalTo,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(subscriptionService.listUserSubscriptions(tier, status, renewalFrom, renewalTo, page, size));
    }

    @PostMapping("/users/{userId}/override")
    public ResponseEntity<Map<String, String>> overrideSubscription(
            @PathVariable Long userId, @RequestBody Map<String, Object> body, HttpServletRequest http) {
        Object planIdRaw = body.get("planId");
        if (planIdRaw == null) {
            throw new ApiException("planId is required", HttpStatus.BAD_REQUEST);
        }
        long planId;
        try {
            planId = Long.parseLong(planIdRaw.toString().trim());
        } catch (NumberFormatException e) {
            throw new ApiException("Invalid planId", HttpStatus.BAD_REQUEST);
        }
        String reason = (String) body.getOrDefault("reason", "");
        return ResponseEntity.ok(subscriptionService.overrideSubscription(currentAdminId(), userId, planId, reason, http.getRemoteAddr()));
    }

    /**
     * Cancels a member's subscription now. Without this the tier would survive
     * until the end of the paid period, so the member would keep chat, calls and
     * file sharing for a plan they had already walked away from.
     */
    @PostMapping("/users/{userId}/cancel")
    public ResponseEntity<Map<String, Object>> cancelSubscription(@PathVariable Long userId) {
        boolean demoted = expiryService.cancelSubscription(userId);
        return ResponseEntity.ok(Map.of("cancelled", true, "movedToFree", demoted));
    }

    /** Runs the expiry sweep on demand instead of waiting for the hourly cron. */
    @PostMapping("/sweep-expired")
    public ResponseEntity<Map<String, Object>> sweepExpired() {
        return ResponseEntity.ok(Map.of("movedToFree", expiryService.expireLapsedSubscriptions()));
    }

    @GetMapping("/analytics")
    public ResponseEntity<Map<String, Object>> analytics() {
        return ResponseEntity.ok(subscriptionService.getAnalytics());
    }

    private Long currentAdminId() {
        User admin = CurrentUser.get();
        if (admin == null) {
            throw new com.roadnet.exception.ApiException("Not authenticated", org.springframework.http.HttpStatus.UNAUTHORIZED);
        }
        return admin.getId();
    }
}
