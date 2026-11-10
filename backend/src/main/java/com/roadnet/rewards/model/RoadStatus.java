package com.roadnet.rewards.model;

/**
 * Road Status tiers (ROAD-NET-STRATEGY-DOC §6). Thresholds map straight from the spec.
 */
public enum RoadStatus {
    ROOKIE(0, "Rookie", "Beginning the journey"),
    EXPLORER(100, "Explorer", "Active discovery"),
    CONNECTOR(250, "Connector", "Building connections"),
    SOCIAL(500, "Social", "Consistent participation"),
    ADVENTURER(1000, "Adventurer", "Experiences and community"),
    INFLUENCER(2500, "Influencer", "Leadership and referrals"),
    ROAD_STAR(5000, "Road Star", "High-value community contributor");

    private final long threshold;
    private final String label;
    private final String description;

    RoadStatus(long threshold, String label, String description) {
        this.threshold = threshold;
        this.label = label;
        this.description = description;
    }

    public long getThreshold() { return threshold; }
    public String getLabel() { return label; }
    public String getDescription() { return description; }

    public static RoadStatus forPoints(long points) {
        RoadStatus current = ROOKIE;
        for (RoadStatus s : values()) {
            if (points >= s.threshold) current = s;
        }
        return current;
    }

    public static RoadStatus next(RoadStatus current) {
        RoadStatus[] all = values();
        for (int i = 0; i < all.length - 1; i++) {
            if (all[i] == current) return all[i + 1];
        }
        return null;
    }
}