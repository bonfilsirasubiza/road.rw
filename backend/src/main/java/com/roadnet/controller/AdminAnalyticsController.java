package com.roadnet.controller;

import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.AnalyticsService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/analytics")
@PreAuthorize("hasAnyRole('SUPER_ADMIN','ANALYST_READONLY','FINANCE_ADMIN','TRUST_SAFETY_MODERATOR')")
public class AdminAnalyticsController {

    private final AnalyticsService analyticsService;

    public AdminAnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    @GetMapping("/user-growth")
    public ResponseEntity<Map<String, Object>> userGrowth(
            @RequestParam(required = false) String groupBy,
            @RequestParam(required = false) String range) {
        return ResponseEntity.ok(analyticsService.userGrowth(groupBy, range));
    }

    @GetMapping("/geo-distribution")
    public ResponseEntity<Map<String, Object>> geoDistribution() {
        return ResponseEntity.ok(analyticsService.geoDistribution());
    }

    @GetMapping("/matching")
    public ResponseEntity<Map<String, Object>> matching() {
        return ResponseEntity.ok(analyticsService.matchingAnalytics());
    }

    @GetMapping("/connection-funnel")
    public ResponseEntity<Map<String, Object>> connectionFunnel() {
        return ResponseEntity.ok(analyticsService.connectionFunnel());
    }

    @GetMapping("/marketplace")
    public ResponseEntity<Map<String, Object>> marketplace() {
        return ResponseEntity.ok(analyticsService.marketplaceAnalytics());
    }

    @GetMapping("/revenue")
    public ResponseEntity<Map<String, Object>> revenue() {
        return ResponseEntity.ok(analyticsService.revenueAnalytics());
    }

    @GetMapping("/safety")
    public ResponseEntity<Map<String, Object>> safety() {
        return ResponseEntity.ok(analyticsService.safetyAnalytics());
    }

    @GetMapping("/export")
    public ResponseEntity<Map<String, Object>> export(
            @RequestParam(required = false) String type,
            @RequestParam(required = false, defaultValue = "csv") String format) {
        return ResponseEntity.ok(analyticsService.exportSummary(type, format));
    }

    @GetMapping("/scheduled-reports")
    public ResponseEntity<List<Map<String, Object>>> scheduledReports() {
        return ResponseEntity.ok(analyticsService.listScheduledReports());
    }

    @PostMapping("/scheduled-reports")
    public ResponseEntity<Map<String, Object>> createScheduledReport(@RequestBody Map<String, Object> payload,
                                                                     HttpServletRequest http) {
        return ResponseEntity.ok(analyticsService.createScheduledReport(payload,
                currentAdminId(), http.getRemoteAddr()));
    }

    @DeleteMapping("/scheduled-reports/{id}")
    public ResponseEntity<Map<String, String>> deleteScheduledReport(@PathVariable Long id) {
        analyticsService.deleteScheduledReport(id);
        return ResponseEntity.ok(Map.of("deleted", String.valueOf(id)));
    }

    private Long currentAdminId() {
        User admin = CurrentUser.get();
        if (admin == null) {
            throw new ApiException("Not authenticated", HttpStatus.UNAUTHORIZED);
        }
        return admin.getId();
    }
}