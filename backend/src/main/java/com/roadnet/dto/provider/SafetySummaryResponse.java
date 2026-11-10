package com.roadnet.dto.provider;

import java.util.List;

public class SafetySummaryResponse {

    private long totalReports;
    private long openReports;
    private long blockedUsers;
    private List<SafetyReportResponse> reports;

    public long getTotalReports() {
        return totalReports;
    }

    public void setTotalReports(long totalReports) {
        this.totalReports = totalReports;
    }

    public long getOpenReports() {
        return openReports;
    }

    public void setOpenReports(long openReports) {
        this.openReports = openReports;
    }

    public long getBlockedUsers() {
        return blockedUsers;
    }

    public void setBlockedUsers(long blockedUsers) {
        this.blockedUsers = blockedUsers;
    }

    public List<SafetyReportResponse> getReports() {
        return reports;
    }

    public void setReports(List<SafetyReportResponse> reports) {
        this.reports = reports;
    }
}