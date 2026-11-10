package com.roadnet.dto;

import java.util.List;
import java.util.Map;

public class AnalyticsUserGrowth {

    private List<Map<String, Object>> trend;
    private String groupBy;
    private String range;
    private long totalNewUsers;

    public List<Map<String, Object>> getTrend() { return trend; }
    public void setTrend(List<Map<String, Object>> trend) { this.trend = trend; }
    public String getGroupBy() { return groupBy; }
    public void setGroupBy(String groupBy) { this.groupBy = groupBy; }
    public String getRange() { return range; }
    public void setRange(String range) { this.range = range; }
    public long getTotalNewUsers() { return totalNewUsers; }
    public void setTotalNewUsers(long totalNewUsers) { this.totalNewUsers = totalNewUsers; }
}