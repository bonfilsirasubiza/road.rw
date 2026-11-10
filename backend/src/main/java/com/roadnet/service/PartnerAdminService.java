package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.model.organization.Organization;
import com.roadnet.model.enums.AccountType;
import com.roadnet.model.enums.NotificationType;
import com.roadnet.model.enums.UserStatus;
import com.roadnet.model.organization.OrganizationStatus;
import com.roadnet.model.provider.ProviderProfile;
import com.roadnet.model.provider.ProviderStatus;
import com.roadnet.repository.UserRepository;
import com.roadnet.repository.organization.OrganizationRepository;
import com.roadnet.repository.provider.ProviderProfileRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Review queue for public partner applications (Phase 5). Applications land in
 * PENDING_ADMIN_REVIEW via /api/auth/partner-apply; admins approve or reject
 * here, which flips the portal profile/org status and notifies the applicant.
 */
@Service
public class PartnerAdminService {

    private final UserRepository userRepository;
    private final ProviderProfileRepository providerProfileRepository;
    private final OrganizationRepository organizationRepository;
    private final NotificationService notifications;
    private final AuditService auditService;

    public PartnerAdminService(UserRepository userRepository,
                               ProviderProfileRepository providerProfileRepository,
                               OrganizationRepository organizationRepository,
                               NotificationService notifications,
                               AuditService auditService) {
        this.userRepository = userRepository;
        this.providerProfileRepository = providerProfileRepository;
        this.organizationRepository = organizationRepository;
        this.notifications = notifications;
        this.auditService = auditService;
    }

    /**
     * Pending applications list. {@code kind} is PROVIDER or ORGANISATION_AGENCY
     * (default: both). Only pending applications by default.
     */
    @Transactional(readOnly = true)
    public List<Map<String, Object>> list(String kind, Boolean pendingOnly, String status) {
        List<Map<String, Object>> out = new ArrayList<>();
        if (matchesKind(kind, false)) {
            listProviders(pendingOnly, status, out);
        }
        if (matchesKind(kind, true)) {
            listOrganizations(pendingOnly, status, out);
        }
        out.sort((a, b) -> String.valueOf(b.get("createdAt")).compareTo(String.valueOf(a.get("createdAt"))));
        return out;
    }

    private boolean matchesKind(String kind, boolean isOrg) {
        if (kind == null || kind.isBlank()) {
            return true;
        }
        return isOrg
                ? kind.equalsIgnoreCase("ORGANISATION_AGENCY") || kind.equalsIgnoreCase("ORGANIZATION")
                : kind.equalsIgnoreCase("PROVIDER");
    }

    private void listProviders(Boolean pendingOnly, String status, List<Map<String, Object>> out) {
        List<ProviderProfile> profiles = Boolean.TRUE.equals(pendingOnly)
                ? providerProfileRepository.findByStatus(ProviderStatus.PENDING_ADMIN_REVIEW)
                : providerProfileRepository.findAll();
        for (ProviderProfile p : profiles) {
            if (status != null && !status.isBlank()
                    && !p.getStatus().name().equalsIgnoreCase(status)) {
                continue;
            }
            userRepository.findById(p.getUserId()).ifPresent(u ->
                    out.add(row(u, "PROVIDER", p.getStatus().name(), p.getBusinessName(),
                            p.getCreatedAt(), p.getRejectionReason())));
        }
    }

    private void listOrganizations(Boolean pendingOnly, String status, List<Map<String, Object>> out) {
        List<Organization> orgs = Boolean.TRUE.equals(pendingOnly)
                ? organizationRepository.findByStatus(OrganizationStatus.PENDING_ADMIN_REVIEW)
                : organizationRepository.findAll();
        for (Organization o : orgs) {
            if (status != null && !status.isBlank()
                    && !o.getStatus().name().equalsIgnoreCase(status)) {
                continue;
            }
            userRepository.findById(o.getOwnerUserId()).ifPresent(u ->
                    out.add(row(u, "ORGANISATION_AGENCY", o.getStatus().name(), o.getBusinessName(),
                            o.getCreatedAt(), o.getRejectionReason())));
        }
    }

    private Map<String, Object> row(User u, String type, String status, String businessName,
                                    java.time.LocalDateTime createdAt, String rejectionReason) {
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("userId", u.getId());
        r.put("type", type);
        r.put("status", status.toUpperCase(Locale.ROOT));
        r.put("businessName", businessName);
        r.put("email", u.getEmail());
        r.put("displayName", u.getDisplayName());
        r.put("country", u.getCountry() == null ? null : u.getCountry().getName());
        r.put("city", u.getCity());
        r.put("userStatus", u.getStatus().name());
        r.put("verified", u.isVerified());
        r.put("rejectionReason", rejectionReason);
        r.put("createdAt", createdAt);
        return r;
    }

    @Transactional
    public Map<String, Object> review(Long adminUserId, Long userId, boolean approve, String reason, String ip) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
        if (user.getAccountType() != AccountType.PROVIDER
                && user.getAccountType() != AccountType.ORGANISATION_AGENCY) {
            throw new ApiException("This account is not a partner application", HttpStatus.BAD_REQUEST);
        }

        /* A rejection must always carry a reason so the applicant knows what to
           fix before re-applying. */
        String rejectionReason = approve ? null : (reason == null ? "" : reason.trim());
        if (!approve && rejectionReason.isEmpty()) {
            throw new ApiException("A rejection reason is required", HttpStatus.BAD_REQUEST);
        }

        String target;
        String before;
        String after;
        if (user.getAccountType() == AccountType.PROVIDER) {
            ProviderProfile p = providerProfileRepository.findByUserId(userId)
                    .orElseThrow(() -> new ApiException("Provider profile not found", HttpStatus.NOT_FOUND));
            before = p.getStatus().name();
            p.setStatus(approve ? ProviderStatus.ACTIVE : ProviderStatus.REJECTED);
            p.setRejectionReason(rejectionReason);
            providerProfileRepository.save(p);
            after = p.getStatus().name();
            target = "PROVIDER_PROFILE";
        } else {
            Organization o = organizationRepository.findByOwnerUserId(userId)
                    .orElseThrow(() -> new ApiException("Organisation account not found", HttpStatus.NOT_FOUND));
            before = o.getStatus().name();
            o.setStatus(approve ? OrganizationStatus.ACTIVE : OrganizationStatus.REJECTED);
            o.setRejectionReason(rejectionReason);
            organizationRepository.save(o);
            after = o.getStatus().name();
            target = "ORGANIZATION";
        }

        user.setVerified(approve);
        user.setStatus(approve ? UserStatus.ACTIVE : UserStatus.PENDING);
        userRepository.save(user);

        NotificationType type = approve
                ? NotificationType.PARTNER_ACCOUNT_APPROVED
                : NotificationType.PARTNER_ACCOUNT_REJECTED;
        notifications.createNotification(userId, type,
                approve ? "Partner application approved" : "Partner application not approved",
                approve
                        ? "Congratulations " + user.getDisplayName() + " — your account is now active. Welcome aboard!"
                        : "Thanks for applying, " + user.getDisplayName()
                        + ". We could not approve your account at this time. Reason: " + rejectionReason
                        + ". You can update your details and re-apply.",
                null);

        Map<String, Object> afterState = new LinkedHashMap<>();
        afterState.put("status", after);
        if (rejectionReason != null) {
            afterState.put("reason", rejectionReason);
        }
        auditService.record(adminUserId,
                "PARTNER_" + (approve ? "APPROVE" : "REJECT"), target, String.valueOf(userId),
                Map.of("status", before),
                afterState, ip);

        return row(user, user.getAccountType().name(), after, user.getDisplayName(),
                user.getCreatedAt(), rejectionReason);
    }
}