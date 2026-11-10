package com.roadnet.dto.organization;

import java.math.BigDecimal;
import java.util.Map;

public class OrganizationDashboardResponse {

    private long managedProfileCount;
    private long totalListings;
    private long liveListings;
    private long totalBookings;
    private long requestedBookings;
    private long confirmedBookings;
    private long completedBookings;
    private long totalReviews;
    private double averageRating;
    private BigDecimal totalNetEarnings;
    private long openSafetyReports;
    private Map<String, Object> weeklyBookings;

    public long getManagedProfileCount() {
        return managedProfileCount;
    }

    public void setManagedProfileCount(long managedProfileCount) {
        this.managedProfileCount = managedProfileCount;
    }

    public long getTotalListings() {
        return totalListings;
    }

    public void setTotalListings(long totalListings) {
        this.totalListings = totalListings;
    }

    public long getLiveListings() {
        return liveListings;
    }

    public void setLiveListings(long liveListings) {
        this.liveListings = liveListings;
    }

    public long getTotalBookings() {
        return totalBookings;
    }

    public void setTotalBookings(long totalBookings) {
        this.totalBookings = totalBookings;
    }

    public long getRequestedBookings() {
        return requestedBookings;
    }

    public void setRequestedBookings(long requestedBookings) {
        this.requestedBookings = requestedBookings;
    }

    public long getConfirmedBookings() {
        return confirmedBookings;
    }

    public void setConfirmedBookings(long confirmedBookings) {
        this.confirmedBookings = confirmedBookings;
    }

    public long getCompletedBookings() {
        return completedBookings;
    }

    public void setCompletedBookings(long completedBookings) {
        this.completedBookings = completedBookings;
    }

    public long getTotalReviews() {
        return totalReviews;
    }

    public void setTotalReviews(long totalReviews) {
        this.totalReviews = totalReviews;
    }

    public double getAverageRating() {
        return averageRating;
    }

    public void setAverageRating(double averageRating) {
        this.averageRating = averageRating;
    }

    public BigDecimal getTotalNetEarnings() {
        return totalNetEarnings;
    }

    public void setTotalNetEarnings(BigDecimal totalNetEarnings) {
        this.totalNetEarnings = totalNetEarnings;
    }

    public long getOpenSafetyReports() {
        return openSafetyReports;
    }

    public void setOpenSafetyReports(long openSafetyReports) {
        this.openSafetyReports = openSafetyReports;
    }

    public Map<String, Object> getWeeklyBookings() {
        return weeklyBookings;
    }

    public void setWeeklyBookings(Map<String, Object> weeklyBookings) {
        this.weeklyBookings = weeklyBookings;
    }
}