package com.roadnet.controller;

import com.roadnet.model.ConsentLog;
import com.roadnet.model.DataAccessRequest;
import com.roadnet.model.PrivacyPolicyVersion;
import com.roadnet.model.User;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.PrivacyService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/privacy")
@PreAuthorize("hasAnyRole('SUPER_ADMIN','TRUST_SAFETY_MODERATOR')")
public class AdminPrivacyController {

    private final PrivacyService privacyService;

    public AdminPrivacyController(PrivacyService privacyService) {
        this.privacyService = privacyService;
    }

    @GetMapping("/data-requests")
    public ResponseEntity<List<DataAccessRequest>> listDataRequests(
            @RequestParam(required = false) String type) {
        return ResponseEntity.ok(privacyService.listDataRequests(type));
    }

    @PostMapping("/data-requests/{id}/complete")
    public ResponseEntity<Map<String, String>> completeDataRequest(
            @PathVariable Long id, HttpServletRequest http) {
        Long adminId = currentAdminId();
        return ResponseEntity.ok(privacyService.completeDataRequest(adminId, id, http.getRemoteAddr()));
    }

    @PostMapping("/data-requests/{id}/deny")
    public ResponseEntity<Map<String, String>> denyDataRequest(
            @PathVariable Long id, HttpServletRequest http) {
        Long adminId = currentAdminId();
        return ResponseEntity.ok(privacyService.denyDataRequest(adminId, id, http.getRemoteAddr()));
    }

    @GetMapping("/visibility-audit")
    public ResponseEntity<List<Map<String, Object>>> visibilityAudit() {
        return ResponseEntity.ok(privacyService.visibilityAudit());
    }

    @GetMapping("/policy-versions")
    public ResponseEntity<List<PrivacyPolicyVersion>> listPolicyVersions() {
        return ResponseEntity.ok(privacyService.listPolicyVersions());
    }

    @PostMapping("/policy-versions")
    public ResponseEntity<PrivacyPolicyVersion> createPolicyVersion(
            @RequestBody PrivacyPolicyVersion body, HttpServletRequest http) {
        Long adminId = currentAdminId();
        return ResponseEntity.ok(privacyService.createPolicyVersion(adminId, body, http.getRemoteAddr()));
    }

    @PostMapping("/policy-versions/{id}/publish")
    public ResponseEntity<PrivacyPolicyVersion> publishPolicyVersion(
            @PathVariable Long id, HttpServletRequest http) {
        Long adminId = currentAdminId();
        return ResponseEntity.ok(privacyService.publishPolicyVersion(adminId, id, http.getRemoteAddr()));
    }

    @GetMapping("/consent-log")
    public ResponseEntity<List<ConsentLog>> listConsentLogs(
            @RequestParam(required = false) Long userId) {
        return ResponseEntity.ok(privacyService.listConsentLogs(userId));
    }

    private Long currentAdminId() {
        User admin = CurrentUser.get();
        if (admin == null) {
            throw new com.roadnet.exception.ApiException("Not authenticated", org.springframework.http.HttpStatus.UNAUTHORIZED);
        }
        return admin.getId();
    }
}
