package com.roadnet.model;

import com.roadnet.model.enums.StoryMediaType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

/**
 * An ephemeral member story (distinct from the 7-day moments feed).
 *
 * <p>A story carries 9:16 media published by the story editor and lives for a
 * natural 24 hours ({@code expires_at}). {@code active_until} starts equal to
 * {@code expires_at} and is only pushed forward by a paid extension, so an
 * unmodified story leaves the carousel after 24h while a subscriber can keep it
 * alive. The carousel query filters on {@code active_until > now}.
 */
@Entity
@Table(name = "stories")
public class Story {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "author_id", nullable = false)
    private Long authorId;

    @Column(name = "media_url", nullable = false, length = 500)
    private String mediaUrl;

    @Enumerated(EnumType.STRING)
    @Column(name = "media_type", nullable = false, length = 16)
    private StoryMediaType mediaType;

    @Column(length = 300)
    private String caption;

    @Column(name = "music_track", length = 200)
    private String musicTrack;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    /** Natural 24h expiry, immutable. */
    @Column(name = "expires_at", nullable = false)
    private LocalDateTime expiresAt;

    /** Effective end of life; starts = expires_at, advanced only by paid extension. */
    @Column(name = "active_until", nullable = false)
    private LocalDateTime activeUntil;

    @Column(name = "duration_days", nullable = false)
    private Integer durationDays = 1;

    @Column(nullable = false, length = 20)
    private String visibility = "public";

    @Column(name = "has_music", nullable = false)
    private Boolean hasMusic = false;

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (createdAt == null) { createdAt = now; }
        if (expiresAt == null) { expiresAt = createdAt.plusHours(24); }
        if (activeUntil == null) { activeUntil = expiresAt; }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getAuthorId() { return authorId; }
    public void setAuthorId(Long authorId) { this.authorId = authorId; }
    public String getMediaUrl() { return mediaUrl; }
    public void setMediaUrl(String mediaUrl) { this.mediaUrl = mediaUrl; }
    public StoryMediaType getMediaType() { return mediaType; }
    public void setMediaType(StoryMediaType mediaType) { this.mediaType = mediaType; }
    public String getCaption() { return caption; }
    public void setCaption(String caption) { this.caption = caption; }
    public String getMusicTrack() { return musicTrack; }
    public void setMusicTrack(String musicTrack) { this.musicTrack = musicTrack; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getExpiresAt() { return expiresAt; }
    public void setExpiresAt(LocalDateTime expiresAt) { this.expiresAt = expiresAt; }
    public LocalDateTime getActiveUntil() { return activeUntil; }
    public void setActiveUntil(LocalDateTime activeUntil) { this.activeUntil = activeUntil; }
    public Integer getDurationDays() { return durationDays; }
    public void setDurationDays(Integer durationDays) { this.durationDays = durationDays; }
    public String getVisibility() { return visibility; }
    public void setVisibility(String visibility) { this.visibility = visibility; }
    public Boolean getHasMusic() { return hasMusic; }
    public void setHasMusic(Boolean hasMusic) { this.hasMusic = hasMusic; }
}
