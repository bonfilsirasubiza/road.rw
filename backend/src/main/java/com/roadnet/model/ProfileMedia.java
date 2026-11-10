package com.roadnet.model;

import com.roadnet.model.enums.MediaModerationStatus;
import com.roadnet.model.enums.MediaType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "profile_media")
public class ProfileMedia {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "profile_id", nullable = false)
    private Long profileId;

    @Column(nullable = false, length = 500)
    private String url;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private MediaType type = MediaType.PHOTO;

    @Enumerated(EnumType.STRING)
    @Column(name = "moderation_status", nullable = false, length = 20)
    private MediaModerationStatus moderationStatus = MediaModerationStatus.PENDING;

    @Column(name = "auto_flag_reason", length = 200)
    private String autoFlagReason;

    @Column(name = "reviewed_by_admin_id")
    private Long reviewedByAdminId;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getProfileId() { return profileId; }
    public void setProfileId(Long profileId) { this.profileId = profileId; }
    public String getUrl() { return url; }
    public void setUrl(String url) { this.url = url; }
    public MediaType getType() { return type; }
    public void setType(MediaType type) { this.type = type; }
    public MediaModerationStatus getModerationStatus() { return moderationStatus; }
    public void setModerationStatus(MediaModerationStatus moderationStatus) { this.moderationStatus = moderationStatus; }
    public String getAutoFlagReason() { return autoFlagReason; }
    public void setAutoFlagReason(String autoFlagReason) { this.autoFlagReason = autoFlagReason; }
    public Long getReviewedByAdminId() { return reviewedByAdminId; }
    public void setReviewedByAdminId(Long reviewedByAdminId) { this.reviewedByAdminId = reviewedByAdminId; }
}
