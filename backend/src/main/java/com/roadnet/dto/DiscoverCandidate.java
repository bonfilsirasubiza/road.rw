package com.roadnet.dto;

import java.time.LocalDate;

public class DiscoverCandidate {
    private Long id;
    private String displayName;
    private String profileImage;
    private String backgroundImage;
    private String city;
    private String country;
    private int compatibilityPercentage;
    private CompatibilityResult compatibilityBreakdown;
    private String interactionStatus;
    private boolean connected;
    private boolean canIntroduce;
    private boolean passportActive;
    private String passportCity;
    private String passportCountry;
    private LocalDate passportArrival;
    private boolean blueTick;
    /**
     * Behaviour-based reputation badges (GENTLEMAN, GENEROUS, WEALTH) with their
     * level, so a card can show what the system has actually observed about this
     * person rather than asking the viewer to take it on trust. Empty when the
     * member has not earned any yet.
     */
    private java.util.List<ReputationBadgeView> badges = new java.util.ArrayList<>();
    /** True when this person is an active Road Manager (Platinum-gated capability). */
    private boolean roadManager;
    /** Social proof counters: engagement this person has received. */
    private long likeCount;
    private long commentCount;
    private long subscribeCount;
    private long followCount;

    public DiscoverCandidate() {}

    /** Read-only projection of one reputation badge. */
    public record ReputationBadgeView(String type, int level) {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getDisplayName() { return displayName; }
    public void setDisplayName(String displayName) { this.displayName = displayName; }
    public String getProfileImage() { return profileImage; }
    public void setProfileImage(String profileImage) { this.profileImage = profileImage; }
    public String getBackgroundImage() { return backgroundImage; }
    public void setBackgroundImage(String backgroundImage) { this.backgroundImage = backgroundImage; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public String getCountry() { return country; }
    public void setCountry(String country) { this.country = country; }
    public int getCompatibilityPercentage() { return compatibilityPercentage; }
    public void setCompatibilityPercentage(int compatibilityPercentage) { this.compatibilityPercentage = compatibilityPercentage; }
    public CompatibilityResult getCompatibilityBreakdown() { return compatibilityBreakdown; }
    public void setCompatibilityBreakdown(CompatibilityResult compatibilityBreakdown) { this.compatibilityBreakdown = compatibilityBreakdown; }
    public String getInteractionStatus() { return interactionStatus; }
    public void setInteractionStatus(String interactionStatus) { this.interactionStatus = interactionStatus; }
    public boolean isConnected() { return connected; }
    public void setConnected(boolean connected) { this.connected = connected; }
    public boolean isCanIntroduce() { return canIntroduce; }
    public void setCanIntroduce(boolean canIntroduce) { this.canIntroduce = canIntroduce; }
    public boolean isPassportActive() { return passportActive; }
    public void setPassportActive(boolean passportActive) { this.passportActive = passportActive; }
    public String getPassportCity() { return passportCity; }
    public void setPassportCity(String passportCity) { this.passportCity = passportCity; }
    public String getPassportCountry() { return passportCountry; }
    public void setPassportCountry(String passportCountry) { this.passportCountry = passportCountry; }
    public LocalDate getPassportArrival() { return passportArrival; }
    public void setPassportArrival(LocalDate passportArrival) { this.passportArrival = passportArrival; }
    public boolean isBlueTick() { return blueTick; }
    public void setBlueTick(boolean blueTick) { this.blueTick = blueTick; }
    public java.util.List<ReputationBadgeView> getBadges() { return badges; }
    public void setBadges(java.util.List<ReputationBadgeView> badges) { this.badges = badges; }
    public boolean isRoadManager() { return roadManager; }
    public void setRoadManager(boolean roadManager) { this.roadManager = roadManager; }
    public long getLikeCount() { return likeCount; }
    public void setLikeCount(long likeCount) { this.likeCount = likeCount; }
    public long getCommentCount() { return commentCount; }
    public void setCommentCount(long commentCount) { this.commentCount = commentCount; }
    public long getSubscribeCount() { return subscribeCount; }
    public void setSubscribeCount(long subscribeCount) { this.subscribeCount = subscribeCount; }
    public long getFollowCount() { return followCount; }
    public void setFollowCount(long followCount) { this.followCount = followCount; }
}
