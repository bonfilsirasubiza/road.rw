package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.model.enums.UserStatus;
import com.roadnet.model.organization.Organization;
import com.roadnet.model.organization.OrganizationStatus;
import com.roadnet.model.provider.ProviderProfile;
import com.roadnet.model.provider.ProviderStatus;
import com.roadnet.repository.UserRepository;
import com.roadnet.repository.organization.OrganizationRepository;
import com.roadnet.repository.provider.ProviderProfileRepository;
import com.roadnet.model.enums.NotificationType;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Admin moderation surface for the REAL portal organization model (`organizations` table).
 * Replaces the previous implementation that operated on the orphaned `organization_accounts`
 * rows (see docs/AUDIT-REPORT-PHASE-3.md) — admin approve/reject/suspend now drives the same
 * entity the org portal uses, so a rejected org can no longer keep operating.
 */
@Service
public class AdminOrganizationService {

    private final OrganizationRepository orgRepository;
    private final ProviderProfileRepository profileRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;
    private final NotificationService notificationService;

    public AdminOrganizationService(OrganizationRepository orgRepository,
                                    ProviderProfileRepository profileRepository,
                                    UserRepository userRepository,
                                    AuditService auditService,
                                    NotificationService notificationService) {
        this.orgRepository = orgRepository;
        this.profileRepository = profileRepository;
        this.userRepository = userRepository;
        this.auditService = auditService;
        this.notificationService = notificationService;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listOrganizations(String status) {
        String wanted = (status == null || status.isBlank()) ? null : status.trim().toUpperCase();
        List<Organization> orgs = orgRepository.findAll();
        List<Map<String, Object>> result = new ArrayList<>();
        for (Organization org : orgs) {
            if (wanted != null && !org.getStatus().name().equals(wanted)) {
                continue;
            }
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", org.getId());
            row.put("userId", org.getOwnerUserId());
            row.put("orgName", org.getBusinessName());
            row.put("status", org.getStatus().name());
            row.put("createdAt", org.getCreatedAt());
            row.put("members", profileRepository.findByOrganizationId(org.getId()).size());
            userRepository.findById(org.getOwnerUserId()).ifPresent(u -> {
                row.put("ownerEmail", u.getEmail());
                row.put("ownerName", u.getDisplayName());
            });
            result.add(row);
        }
        return result;
    }

    @Transactional
    public Map<String, String> reviewOrganization(Long adminUserId, Long orgId, boolean approve, String ip) {
        Organization org = requireOrg(orgId);
        OrganizationStatus before = org.getStatus();
        org.setStatus(approve ? OrganizationStatus.ACTIVE : OrganizationStatus.REJECTED);
        orgRepository.save(org);

        auditService.record(adminUserId, approve ? "ORG_APPROVE" : "ORG_REJECT", "ORGANIZATION",
                String.valueOf(orgId), Map.of("status", before.name()), Map.of("status", org.getStatus().name()), ip);
        notifyOwner(org, approve
                ? "Organization Approved"
                : "Organization Rejected",
                approve
                        ? "Congratulations! Your organization \"" + org.getBusinessName() + "\" has been approved."
                        : "Your organization \"" + org.getBusinessName() + "\" was rejected. Please review and re-submit.");
        return Map.of("action", approve ? "APPROVED" : "REJECTED", "status", org.getStatus().name());
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getMembers(Long orgId) {
        requireOrg(orgId);
        List<Map<String, Object>> members = new ArrayList<>();
        for (ProviderProfile p : profileRepository.findByOrganizationId(orgId)) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", p.getId());
            row.put("userId", p.getUserId());
            row.put("status", p.getStatus().name());
            userRepository.findById(p.getUserId()).ifPresent(u -> {
                row.put("email", u.getEmail());
                row.put("displayName", u.getDisplayName());
                row.put("accountType", u.getAccountType() == null ? null : u.getAccountType().name());
            });
            members.add(row);
        }
        return members;
    }

    @Transactional
    public Map<String, String> suspendOrganization(Long adminUserId, Long orgId, String ip) {
        Organization org = requireOrg(orgId);
        org.setStatus(OrganizationStatus.SUSPENDED);
        orgRepository.save(org);
        auditService.record(adminUserId, "ORG_SUSPEND", "ORGANIZATION", String.valueOf(orgId),
                null, Map.of("status", org.getStatus().name()), ip);
        notifyOwner(org, "Organization Suspended",
                "Your organization \"" + org.getBusinessName() + "\" has been suspended. Contact support for details.");
        return Map.of("action", "SUSPENDED", "status", org.getStatus().name());
    }

    @Transactional
    public Map<String, String> suspendMember(Long adminUserId, Long memberId, String ip) {
        ProviderProfile profile = profileRepository.findById(memberId)
                .orElseThrow(() -> new ApiException("Member profile not found: " + memberId, HttpStatus.NOT_FOUND));
        profile.setStatus(ProviderStatus.SUSPENDED);
        profileRepository.save(profile);
        userRepository.findById(profile.getUserId()).ifPresent(u -> {
            u.setStatus(UserStatus.SUSPENDED);
            u.revokeSessions();
            userRepository.save(u);
            notificationService.createNotification(u.getId(), NotificationType.ACCOUNT_SECURITY,
                    "Account Suspended",
                    "Your organization member profile has been suspended by an administrator.",
                    memberId);
        });
        auditService.record(adminUserId, "ORG_MEMBER_SUSPEND", "PROVIDER_PROFILE",
                String.valueOf(memberId), null,
                Map.of("status", ProviderStatus.SUSPENDED.name()), ip);
        return Map.of("action", "MEMBER_SUSPENDED");
    }

    private void notifyOwner(Organization org, String title, String message) {
        if (org.getOwnerUserId() != null) {
            notificationService.createNotification(org.getOwnerUserId(), NotificationType.ACCOUNT_SECURITY, title, message, org.getId());
        }
    }

    private Organization requireOrg(Long orgId) {
        return orgRepository.findById(orgId)
                .orElseThrow(() -> new ApiException("Organization not found: " + orgId, HttpStatus.NOT_FOUND));
    }
}