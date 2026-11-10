package com.roadnet.dto.organization;

import com.roadnet.dto.provider.SafetyReportResponse;

public class OrganizationSafetyReportResponse {

    private Long profileId;
    private String profileName;
    private SafetyReportResponse report;

    public Long getProfileId() {
        return profileId;
    }

    public void setProfileId(Long profileId) {
        this.profileId = profileId;
    }

    public String getProfileName() {
        return profileName;
    }

    public void setProfileName(String profileName) {
        this.profileName = profileName;
    }

    public SafetyReportResponse getReport() {
        return report;
    }

    public void setReport(SafetyReportResponse report) {
        this.report = report;
    }
}