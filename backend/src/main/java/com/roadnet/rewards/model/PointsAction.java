package com.roadnet.rewards.model;

/**
 * Point-earning actions (ROAD-NET-STRATEGY-DOC §5). Value = initial points awarded.
 * Values are the product spec; do not change without the strategy owner.
 */
public enum PointsAction {
    PROFILE_COMPLETE(10, "Complete profile"),
    PHONE_VERIFIED(10, "Phone verification"),
    IDENTITY_VERIFIED(30, "Identity verification"),
    MEANINGFUL_INTERACTION(3, "Meaningful interaction"),
    SUCCESSFUL_MATCH(5, "Successful match"),
    CARD_SENT(10, "Send a Road Card"),
    EVENT_ATTENDED(20, "Attend an event"),
    EVENT_BRING_FRIEND(15, "Bring a verified friend"),
    EVENT_CHALLENGE(10, "Complete a verified challenge"),
    EVENT_PURCHASE(10, "Purchase a qualifying experience"),
    REFERRAL_VERIFIED_FRIEND(15, "Invite a verified friend"),
    SUCCESSFUL_DOUBLE_DATE(25, "Successful double date"),
    POSITIVE_FEEDBACK(10, "Positive post-date feedback"),
    REFERRAL_PAYING_USER(50, "Refer a paying user"),
    MISSION_COMPLETED(0, "Road mission");

    private final int value;
    private final String label;

    PointsAction(int value, String label) {
        this.value = value;
        this.label = label;
    }

    public int getValue() { return value; }
    public String getLabel() { return label; }
}