package com.roadnet.model.fantasy;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import java.time.LocalDateTime;

/** A persisted acknowledgement of the Fantasy Safety Centre checklist. */
@Entity
@Table(name = "fantasy_safety_acknowledgements",
        uniqueConstraints = @UniqueConstraint(
                name = "uq_fantasy_safety_user_version",
                columnNames = {"user_id", "checklist_version"}))
public class FantasySafetyAcknowledgement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "checklist_version", nullable = false, length = 20)
    private String checklistVersion;

    @Column(name = "acknowledged_at", nullable = false, updatable = false)
    private LocalDateTime acknowledgedAt;

    @PrePersist
    protected void onCreate() {
        if (acknowledgedAt == null) acknowledgedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public String getChecklistVersion() { return checklistVersion; }
    public void setChecklistVersion(String checklistVersion) { this.checklistVersion = checklistVersion; }
    public LocalDateTime getAcknowledgedAt() { return acknowledgedAt; }
    public void setAcknowledgedAt(LocalDateTime acknowledgedAt) { this.acknowledgedAt = acknowledgedAt; }
}
