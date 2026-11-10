package com.roadnet.dto;

import java.util.List;
import java.util.Map;

public class DashboardSummary {

    private long totalUsers;
    private long verifiedUsers;
    private long unverifiedUsers;
    private double verificationRate;
    private long newUsersLast7Days;
    private long newUsersLast30Days;
    private long newUsersPrev7Days;
    private double userGrowthRate;
    private Map<String, Long> usersByCountry;
    private Map<String, Long> usersByRole;
    private List<DailyCount> userTrendLast30Days;

    public long getTotalUsers() { return totalUsers; }
    public void setTotalUsers(long totalUsers) { this.totalUsers = totalUsers; }
    public long getVerifiedUsers() { return verifiedUsers; }
    public void setVerifiedUsers(long verifiedUsers) { this.verifiedUsers = verifiedUsers; }
    public long getUnverifiedUsers() { return unverifiedUsers; }
    public void setUnverifiedUsers(long unverifiedUsers) { this.unverifiedUsers = unverifiedUsers; }
    public double getVerificationRate() { return verificationRate; }
    public void setVerificationRate(double verificationRate) { this.verificationRate = verificationRate; }
    public long getNewUsersLast7Days() { return newUsersLast7Days; }
    public void setNewUsersLast7Days(long newUsersLast7Days) { this.newUsersLast7Days = newUsersLast7Days; }
    public long getNewUsersLast30Days() { return newUsersLast30Days; }
    public void setNewUsersLast30Days(long newUsersLast30Days) { this.newUsersLast30Days = newUsersLast30Days; }
    public long getNewUsersPrev7Days() { return newUsersPrev7Days; }
    public void setNewUsersPrev7Days(long newUsersPrev7Days) { this.newUsersPrev7Days = newUsersPrev7Days; }
    public double getUserGrowthRate() { return userGrowthRate; }
    public void setUserGrowthRate(double userGrowthRate) { this.userGrowthRate = userGrowthRate; }
    public Map<String, Long> getUsersByCountry() { return usersByCountry; }
    public void setUsersByCountry(Map<String, Long> usersByCountry) { this.usersByCountry = usersByCountry; }
    public Map<String, Long> getUsersByRole() { return usersByRole; }
    public void setUsersByRole(Map<String, Long> usersByRole) { this.usersByRole = usersByRole; }
    public List<DailyCount> getUserTrendLast30Days() { return userTrendLast30Days; }
    public void setUserTrendLast30Days(List<DailyCount> userTrendLast30Days) { this.userTrendLast30Days = userTrendLast30Days; }

    public static class DailyCount {
        private String date;
        private long count;

        public DailyCount() {}
        public DailyCount(String date, long count) {
            this.date = date;
            this.count = count;
        }

        public String getDate() { return date; }
        public void setDate(String date) { this.date = date; }
        public long getCount() { return count; }
        public void setCount(long count) { this.count = count; }
    }
}
