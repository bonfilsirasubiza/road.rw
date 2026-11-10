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
 * An invitation to a specific member to join an experience idea.
 *
 * <p>Consent-first: nothing happens without an explicit Accept. Declining or
 * withdrawing is always one click and carries no penalty. Contact details are
 * never revealed automatically. {@code consentConfirmedAt} records when the
 * invitee ticked the safety/consent screen before accepting.
 */
@Entity
@Table(name = "fantasy_invitations",
        uniqueConstraints = @UniqueConstraint(
                name = "uq_fantasy_invitations_live",
                columnNames = {"experience_id", "invitee_id", "status"}))
public class FantasyInvitation {

    public enum FantasyInvitationStatus { PENDING, ACCEPTED, DECLINED, WITHDRAWN, EXPIRED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "experience_id", nullable = false)
    private Long experienceId;

    @Column(name = "inviter_id", nullable = false)
    private Long inviterId;

    @Column(name = "invitee_id", nullable = false)
    private Long inviteeId;

    @Column(length = 500)
    private String note;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private FantasyInvitationStatus status = FantasyInvitationStatus.PENDING;

    @Column(name = "consent_confirmed_at")
    private LocalDateTime consentConfirmedAt;

    @Column(name = "responded_at")
    private LocalDateTime respondedAt;

    @Column(name = "expires_at")
    private LocalDateTime expiresAt;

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
    public Long getExperienceId() { return experienceId; }
    public void setExperienceId(Long experienceId) { this.experienceId = experienceId; }
    public Long getInviterId() { return inviterId; }
    public void setInviterId(Long inviterId) { this.inviterId = inviterId; }
    public Long getInviteeId() { return inviteeId; }
    public void setInviteeId(Long inviteeId) { this.inviteeId = inviteeId; }
    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
    public FantasyInvitationStatus getStatus() { return status; }
    public void setStatus(FantasyInvitationStatus status) { this.status = status; }
    public LocalDateTime getConsentConfirmedAt() { return consentConfirmedAt; }
    public void setConsentConfirmedAt(LocalDateTime consentConfirmedAt) { this.consentConfirmedAt = consentConfirmedAt; }
    public LocalDateTime getRespondedAt() { return respondedAt; }
    public void setRespondedAt(LocalDateTime respondedAt) { this.respondedAt = respondedAt; }
    public LocalDateTime getExpiresAt() { return expiresAt; }
    public void setExpiresAt(LocalDateTime expiresAt) { this.expiresAt = expiresAt; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
