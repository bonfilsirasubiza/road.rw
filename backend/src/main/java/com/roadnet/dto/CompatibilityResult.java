package com.roadnet.dto;

import java.util.Map;

public class CompatibilityResult {

    private int percentage;
    private Map<String, CategoryScore> breakdown;

    public CompatibilityResult() {}

    public CompatibilityResult(int percentage, Map<String, CategoryScore> breakdown) {
        this.percentage = percentage;
        this.breakdown = breakdown;
    }

    public int getPercentage() { return percentage; }
    public void setPercentage(int percentage) { this.percentage = percentage; }
    public Map<String, CategoryScore> getBreakdown() { return breakdown; }
    public void setBreakdown(Map<String, CategoryScore> breakdown) { this.breakdown = breakdown; }

    public static class CategoryScore {
        private int score;
        private int maximum;

        public CategoryScore() {}

        public CategoryScore(int score, int maximum) {
            this.score = score;
            this.maximum = maximum;
        }

        public int getScore() { return score; }
        public void setScore(int score) { this.score = score; }
        public int getMaximum() { return maximum; }
        public void setMaximum(int maximum) { this.maximum = maximum; }
    }
}
