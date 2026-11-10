package com.roadnet.controller;

import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.AdminUserService;
import com.roadnet.service.SystemSettingsService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class SystemSettingsController {

    private final SystemSettingsService systemSettingsService;
    private final AdminUserService adminUserService;

    public SystemSettingsController(SystemSettingsService systemSettingsService,
                                    AdminUserService adminUserService) {
        this.systemSettingsService = systemSettingsService;
        this.adminUserService = adminUserService;
    }

    // ---- Admin Users ----

    @GetMapping("/admin-users")
    public ResponseEntity<Map<String, Object>> listAdminUsers(
            @RequestParam(required = false) String role,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(adminUserService.listAdminAccounts(role, search, page, size));
    }

    @PostMapping("/admin-users")
    public ResponseEntity<Map<String, Object>> createAdminUser(@RequestBody Map<String, Object> payload,
                                                               HttpServletRequest http) {
        return ResponseEntity.ok(adminUserService.createAdminAccount(payload, currentAdminId(), http.getRemoteAddr()));
    }

    @PutMapping("/admin-users/{id}")
    public ResponseEntity<Map<String, Object>> updateAdminUser(@PathVariable Long id,
                                                               @RequestBody Map<String, Object> payload,
                                                               HttpServletRequest http) {
        return ResponseEntity.ok(adminUserService.updateAdminAccount(id, payload, currentAdminId(), http.getRemoteAddr()));
    }

    @DeleteMapping("/admin-users/{id}")
    public ResponseEntity<Map<String, String>> deleteAdminUser(@PathVariable Long id, HttpServletRequest http) {
        adminUserService.deleteAdminAccount(id, currentAdminId(), http.getRemoteAddr());
        return ResponseEntity.ok(Map.of("deleted", String.valueOf(id)));
    }

    // ---- Security Settings ----

    @GetMapping("/security-settings")
    public ResponseEntity<Map<String, Object>> securitySettings() {
        return ResponseEntity.ok(systemSettingsService.getSecuritySettings());
    }

    @PutMapping("/security-settings")
    public ResponseEntity<Map<String, Object>> updateSecuritySettings(@RequestBody Map<String, Object> payload,
                                                                      HttpServletRequest http) {
        return ResponseEntity.ok(systemSettingsService.updateSecuritySettings(payload, currentAdminId(), http.getRemoteAddr()));
    }

    // ---- Security Event Log ----

    @GetMapping("/security/event-log")
    public ResponseEntity<Page<Map<String, Object>>> securityEventLog(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(systemSettingsService.getSecurityEventLog(page, size));
    }

    // ---- Integrations ----

    @GetMapping("/integrations")
    public ResponseEntity<List<Map<String, Object>>> integrations() {
        return ResponseEntity.ok(systemSettingsService.listIntegrations());
    }

    @PostMapping("/integrations")
    public ResponseEntity<Map<String, Object>> createIntegration(@RequestBody Map<String, Object> payload,
                                                                 HttpServletRequest http) {
        return ResponseEntity.ok(systemSettingsService.createIntegration(payload, currentAdminId(), http.getRemoteAddr()));
    }

    @PutMapping("/integrations/{id}")
    public ResponseEntity<Map<String, Object>> updateIntegration(@PathVariable Long id,
                                                                 @RequestBody Map<String, Object> payload,
                                                                 HttpServletRequest http) {
        return ResponseEntity.ok(systemSettingsService.updateIntegration(id, payload, currentAdminId(), http.getRemoteAddr()));
    }

    @DeleteMapping("/integrations/{id}")
    public ResponseEntity<Map<String, String>> deleteIntegration(@PathVariable Long id, HttpServletRequest http) {
        systemSettingsService.deleteIntegration(id, currentAdminId(), http.getRemoteAddr());
        return ResponseEntity.ok(Map.of("deleted", String.valueOf(id)));
    }

    // ---- Feature Flags ----

    @GetMapping("/feature-flags")
    public ResponseEntity<List<Map<String, Object>>> featureFlags() {
        return ResponseEntity.ok(systemSettingsService.listFeatureFlags());
    }

    @PostMapping("/feature-flags")
    public ResponseEntity<Map<String, Object>> createFeatureFlag(@RequestBody Map<String, Object> payload,
                                                                 HttpServletRequest http) {
        return ResponseEntity.ok(systemSettingsService.createFeatureFlag(payload, currentAdminId(), http.getRemoteAddr()));
    }

    @PutMapping("/feature-flags/{id}")
    public ResponseEntity<Map<String, Object>> updateFeatureFlag(@PathVariable Long id,
                                                                 @RequestBody Map<String, Object> payload,
                                                                 HttpServletRequest http) {
        return ResponseEntity.ok(systemSettingsService.updateFeatureFlag(id, payload, currentAdminId(), http.getRemoteAddr()));
    }

    // ---- Age Gate (subset of security settings) ----

    @GetMapping("/security/age-gate")
    public ResponseEntity<Map<String, Object>> ageGate() {
        Map<String, Object> all = systemSettingsService.getSecuritySettings();
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("minAge", all.getOrDefault("AGE_GATE_MIN_AGE", "18"));
        out.put("enabled", !"0".equals(all.getOrDefault("AGE_GATE_MIN_AGE", "18")));
        return ResponseEntity.ok(out);
    }

    @PutMapping("/security/age-gate")
    public ResponseEntity<Map<String, Object>> updateAgeGate(@RequestBody Map<String, Object> payload,
                                                             HttpServletRequest http) {
        Map<String, Object> update = new LinkedHashMap<>();
        if (payload.containsKey("minAge")) update.put("AGE_GATE_MIN_AGE", String.valueOf(payload.get("minAge")));
        systemSettingsService.updateSecuritySettings(update, currentAdminId(), http.getRemoteAddr());
        return ResponseEntity.ok(
                Map.of("minAge", systemSettingsService.getSecuritySettings().getOrDefault("AGE_GATE_MIN_AGE", "18")));
    }

    // ---- System summary ----

    @GetMapping("/system/summary")
    public ResponseEntity<Map<String, Object>> systemSummary() {
        return ResponseEntity.ok(systemSettingsService.getSystemSummary());
    }

    private Long currentAdminId() {
        User admin = CurrentUser.get();
        if (admin == null) {
            throw new ApiException("Not authenticated", HttpStatus.UNAUTHORIZED);
        }
        return admin.getId();
    }
}
