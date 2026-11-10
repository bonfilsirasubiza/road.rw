package com.roadnet.rewards.model;

public enum CardCategory {
    SOCIAL("Social gestures", 1),
    RELATIONSHIP("Relationship milestones", 2),
    TICKETS("Tickets & events", 3),
    LIFE("Life experiences", 4),
    PREMIUM("Premium collectibles", 5);

    private final String label;
    private final int displayOrder;

    CardCategory(String label, int displayOrder) {
        this.label = label;
        this.displayOrder = displayOrder;
    }

    public String getLabel() {
        return label;
    }

    /**
     * Catalogue position. The enum name alone would sort alphabetically
     * (LIFE, PREMIUM, RELATIONSHIP, SOCIAL), which does not match the order
     * members are meant to browse the catalogues in.
     */
    public int getDisplayOrder() {
        return displayOrder;
    }
}
