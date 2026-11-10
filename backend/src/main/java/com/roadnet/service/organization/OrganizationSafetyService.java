package com.roadnet.service.organization;

import com.roadnet.dto.organization.OrganizationSafetyReportResponse;
import com.roadnet.dto.provider.SafetyReportResponse;
import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.model.organization.Organization;
import com.roadnet.model.provider.ProviderProfile;
import com.roadnet.model.provider.ReportStatus;
import com.roadnet.model.provider.SafetyReport;
import com.roadnet.repository.UserRepository;
import com.roadnet.repository.organization.OrganizationRepository;
import com.roadnet.repository.provider.ProviderProfileRepository;
import com.roadnet.repository.provider.SafetyReportRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Organization oversight of safety reports targeted at managed profiles.
 * Reuses the existing SafetyReport entity — an org can view every report whose
 * target user is on the roster and resolve or dismiss it on behalf.
 */
@Service
public class OrganizationSafetyService {

    private final OrganizationRepository organizationRepository;
    private final ProviderProfileRepository profileRepository;
    private final SafetyReportRepository reportRepository;
    private final UserRepository userRepository;
    private final OrganizationAccessHelper accessHelper;

    public OrganizationSafetyService(OrganizationRepository organizationRepository,
                                     ProviderProfileRepository profileRepository,
                                     SafetyReportRepository reportRepository,
                                     UserRepository userRepository,
                                     OrganizationAccessHelper accessHelper) {
        this.organizationRepository = organizationRepository;
        this.profileRepository = profileRepository;
        this.reportRepository = reportRepository;
        this.userRepository = userRepository;
        this.accessHelper = accessHelper;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> overview(User user) {
        Organization org = accessHelper.requireOrganization(user);
        List<ProviderProfile> roster = rosterInScope(user, org, null);
        int total = 0;
        int open = 0;
        int underReview = 0;
        int blocks = 0;
        for (ProviderProfile profile : roster) {
            long c = reportRepository.countByTargetUserId(profile.getUserId());
            total += c;
            open += reportRepository.countByTargetUserIdAndStatus(profile.getUserId(), ReportStatus.OPEN);
            underReview += reportRepository.countByTargetUserIdAndStatus(profile.getUserId(), ReportStatus.UNDER_REVIEW);
            blocks += reportRepository.findByTargetUserIdOrderByCreatedAtDesc(profile.getUserId())
                    .stream().filter(r -> r.getType() != null && r.getType().name().equalsIgnoreCase("BLOCK")).count();
        }
        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("totalReports", total);
        summary.put("openReports", open);
        summary.put("underReviewReports", underReview);
        summary.put("extremeFlags", blocks);
        return summary;
    }

    @Transactional(readOnly = true)
    public List<OrganizationSafetyReportResponse> listAgainstRoster(User user, Long profileId, String status) {
        Organization org = accessHelper.requireOrganization(user);
        List<ProviderProfile> roster = rosterInScope(user, org, profileId);
        if (profileId != null) {
            requireInRoster(roster, profileId);
        }
        ReportStatus filter = status == null || status.isBlank() ? null : parseStatus(status);
        List<OrganizationSafetyReportResponse> result = new ArrayList<>();
        for (ProviderProfile profile : roster) {
            if (profileId != null && !profile.getId().equals(profileId)) {
                continue;
            }
            for (SafetyReport report : reportRepository.findByTargetUserIdOrderByCreatedAtDesc(profile.getUserId())) {
                if (filter != null && report.getStatus() != filter) {
                    continue;
                }
                OrganizationSafetyReportResponse r = new OrganizationSafetyReportResponse();
                r.setProfileId(profile.getId());
                r.setProfileName(displayName(profile));
                r.setReport(toResponse(report));
                result.add(r);
            }
        }
        result.sort(Comparator.comparing((OrganizationSafetyReportResponse r) ->
                r.getReport().getCreatedAt(), Comparator.nullsLast(Comparator.naturalOrder())).reversed());
        return result;
    }

    /**
     * Resolve or dismiss a report on behalf of an org whose roster the target belongs to.
     */
    @Transactional
    public OrganizationSafetyReportResponse act(User user, Long reportId, ReportStatus newStatus) {
        Organization org = accessHelper.requireOrganization(user);
        java.util.Set<Long> accessible = accessHelper.accessibleProfileIds(user);
        SafetyReport report = reportRepository.findById(reportId)
                .orElseThrow(() -> new ApiException("Report not found", HttpStatus.NOT_FOUND));
        List<ProviderProfile> roster = profileRepository.findByOrganizationId(org.getId());
        ProviderProfile profile = roster.stream()
                .filter(p -> p.getUserId().equals(report.getTargetUserId()))
                .findFirst()
                .orElseThrow(() -> new ApiException("Report does not target a managed profile", HttpStatus.FORBIDDEN));
        if (!accessible.contains(profile.getId())) {
            throw new ApiException("This report is outside your assigned scope", HttpStatus.FORBIDDEN);
        }
        report.setStatus(newStatus);
        SafetyReport saved = reportRepository.save(report);
        OrganizationSafetyReportResponse r = new OrganizationSafetyReportResponse();
        r.setProfileId(profile.getId());
        r.setProfileName(displayName(profile));
        r.setReport(toResponse(saved));
        return r;
    }

    private SafetyReportResponse toResponse(SafetyReport report) {
        SafetyReportResponse response = new SafetyReportResponse();
        response.setId(report.getId());
        response.setTargetUserId(report.getTargetUserId());
        response.setType(report.getType() == null ? null : report.getType().name());
        response.setCategory(report.getCategory());
        response.setDescription(report.getDescription());
        response.setStatus(report.getStatus() == null ? null : report.getStatus().name());
        response.setCreatedAt(report.getCreatedAt() == null ? null : report.getCreatedAt().toString());
        return response;
    }

    private String displayName(ProviderProfile profile) {
        String name = userRepository.findById(profile.getUserId()).map(User::getDisplayName).orElse(null);
        return name != null ? name : profile.getBusinessName();
    }

    private ReportStatus parseStatus(String raw) {
        try {
            return ReportStatus.valueOf(raw.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new ApiException("Invalid report status: " + raw, HttpStatus.BAD_REQUEST);
        }
    }

    private ProviderProfile requireInRoster(List<ProviderProfile> roster, Long profileId) {
        return roster.stream().filter(p -> p.getId().equals(profileId))
                .findFirst()
                .orElseThrow(() -> new ApiException("Managed profile is not part of this organization", HttpStatus.FORBIDDEN));
    }

    private Organization requireOrg(User user) {
        return accessHelper.requireOrganization(user);
    }

    private List<ProviderProfile> rosterInScope(User user, Organization org, Long profileId) {
        java.util.Set<Long> accessible = accessHelper.accessibleProfileIds(user);
        return profileRepository.findByOrganizationId(org.getId()).stream()
                .filter(p -> accessible.contains(p.getId()))
                .toList();
    }
}