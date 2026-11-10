package com.roadnet.model.fantasy;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import java.time.LocalDateTime;

/**
 * A member expressing interest in an experience idea.
 *
 * <p>Expressing interest never contacts the owner and never shares contact
 * details. The owner only sees members whose interest they allowed to be
 * visible ({@code visibleToOwner}).
 */
@Entity
@Table(name = "fantasy_interests",
        uniqueConstraints = @UniqueConstraint(
                name = "uq_fantasy_interest_user_experience",
                columnNames = {"user_id", "experience_id"}))
public class FantasyInterest {

    public enum FantasyInterestStatus { ACTIVE, WITHDRAWN }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "experience_id", nullable = false)
    private Long experienceId;

    @Column(name = "visible_to_owner", nullable = false)
    private boolean visibleToOwner = true;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private FantasyInterestStatus status = FantasyInterestStatus.ACTIVE;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) { createdAt = LocalDateTime.now(); }
        updatedAt = createdAt;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public Long getExperienceId() { return experienceId; }
    public void setExperienceId(Long experienceId) { this.experienceId = experienceId; }
    public boolean isVisibleToOwner() { return visibleToOwner; }
    public void setVisibleToOwner(boolean visibleToOwner) { this.visibleToOwner = visibleToOwner; }
    public FantasyInterestStatus getStatus() { return status; }
    public void setStatus(FantasyInterestStatus status) { this.status = status; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
