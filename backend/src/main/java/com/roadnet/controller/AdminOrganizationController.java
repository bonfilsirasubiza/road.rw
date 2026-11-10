package com.roadnet.controller;

import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.model.provider.ProviderProfile;
import com.roadnet.model.provider.ProviderStatus;
import com.roadnet.repository.provider.ProviderProfileRepository;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.AdminOrganizationService;
import com.roadnet.service.AuditService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/organizations")
@PreAuthorize("hasAnyRole('SUPER_ADMIN','TRUST_SAFETY_MODERATOR','CONTENT_MODERATOR','SUPPORT_AGENT')")
public class AdminOrganizationController {

    private final AdminOrganizationService orgService;
    private final ProviderProfileRepository profileRepository;
    private final AuditService auditService;

    public AdminOrganizationController(AdminOrganizationService orgService,
                                       ProviderProfileRepository profileRepository,
                                       AuditService auditService) {
        this.orgService = orgService;
        this.profileRepository = profileRepository;
        this.auditService = auditService;
    }

    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> list(@RequestParam(required = false) String status) {
        return ResponseEntity.ok(orgService.listOrganizations(status));
    }

    @PostMapping("/{id}/approve")
    public ResponseEntity<Map<String, String>> approve(@PathVariable Long id, HttpServletRequest http) {
        return ResponseEntity.ok(orgService.reviewOrganization(currentAdminId(), id, true, http.getRemoteAddr()));
    }

    @PostMapping("/{id}/reject")
    public ResponseEntity<Map<String, String>> reject(@PathVariable Long id, HttpServletRequest http) {
        return ResponseEntity.ok(orgService.reviewOrganization(currentAdminId(), id, false, http.getRemoteAddr()));
    }

    @GetMapping("/{id}/members")
    public ResponseEntity<List<Map<String, Object>>> members(@PathVariable Long id) {
        return ResponseEntity.ok(orgService.getMembers(id));
    }

    @PostMapping("/{id}/suspend")
    public ResponseEntity<Map<String, String>> suspend(@PathVariable Long id, HttpServletRequest http) {
        return ResponseEntity.ok(orgService.suspendOrganization(currentAdminId(), id, http.getRemoteAddr()));
    }

    @PostMapping("/members/{memberId}/suspend")
    public ResponseEntity<Map<String, String>> suspendMember(@PathVariable Long memberId, HttpServletRequest http) {
        return ResponseEntity.ok(orgService.suspendMember(currentAdminId(), memberId, http.getRemoteAddr()));
    }

    @PostMapping("/managed-profiles/{id}/approve")
    public ResponseEntity<Map<String, Object>> approveManagedProfile(@PathVariable Long id,
                                                                     HttpServletRequest http) {
        return ResponseEntity.ok(modifyManagedProfile(id, ProviderStatus.ACTIVE, http));
    }

    @PostMapping("/managed-profiles/{id}/reject")
    public ResponseEntity<Map<String, Object>> rejectManagedProfile(@PathVariable Long id,
                                                                    HttpServletRequest http) {
        return ResponseEntity.ok(modifyManagedProfile(id, ProviderStatus.REJECTED, http));
    }

    private Map<String, Object> modifyManagedProfile(Long id, ProviderStatus status, HttpServletRequest http) {
        ProviderProfile profile = profileRepository.findById(id)
                .orElseThrow(() -> new ApiException("Managed profile not found", HttpStatus.NOT_FOUND));
        ProviderStatus before = profile.getStatus();
        profile.setStatus(status);
        profileRepository.save(profile);
        // Approving or rejecting a managed profile is a privileged state change;
        // record who did it so the decision is reviewable after the fact.
        auditService.record(currentAdminId(), "MANAGED_PROFILE_" + status.name(), "PROVIDER_PROFILE",
                String.valueOf(id), Map.of("status", before == null ? "UNKNOWN" : before.name()),
                Map.of("status", status.name()), http.getRemoteAddr());
        return Map.of("id", id, "status", status.name());
    }

    private Long currentAdminId() {
        User admin = CurrentUser.get();
        if (admin == null) {
            throw new com.roadnet.exception.ApiException("Not authenticated", org.springframework.http.HttpStatus.UNAUTHORIZED);
        }
        return admin.getId();
    }
}