package com.roadnet.model;

import com.roadnet.model.enums.DivorceRequestStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

/**
 * One member's request to dissolve an existing connection.
 *
 * <p>The connection itself is never touched while this is {@link
 * DivorceRequestStatus#PENDING}: both people keep using the same thread to talk
 * the decision through, and only the initiator can withdraw the request. The
 * connection is dissolved — soft, never deleted — when the respondent accepts,
 * or automatically once {@link #deadlineAt} passes with no answer.
 *
 * <p>The row outlives the connection it ended so the reason for the
 * {@code dissolvedBy} value on {@link Connection} stays auditable.
 */
@Entity
@Table(name = "divorce_requests",
        indexes = @Index(name = "idx_divorce_connection", columnList = "connectionId"))
public class DivorceRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long connectionId;

    @Column(nullable = false)
    private Long initiatorUserId;

    @Column(nullable = false)
    private Long respondentUserId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private DivorceRequestStatus status = DivorceRequestStatus.PENDING;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    /** When the scheduler takes over if the respondent never answers. */
    @Column(nullable = false)
    private LocalDateTime deadlineAt;

    /** Null until the request is resolved (accepted, auto-accepted, cancelled). */
    private LocalDateTime resolvedAt;

    public DivorceRequest() {
    }

    public DivorceRequest(Long connectionId, Long initiatorUserId, Long respondentUserId,
                          LocalDateTime deadlineAt) {
        this.connectionId = connectionId;
        this.initiatorUserId = initiatorUserId;
        this.respondentUserId = respondentUserId;
        this.deadlineAt = deadlineAt;
    }

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (deadlineAt == null) {
            deadlineAt = createdAt.plusDays(7);
        }
    }

    public boolean isPending() {
        return status == DivorceRequestStatus.PENDING;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getConnectionId() {
        return connectionId;
    }

    public void setConnectionId(Long connectionId) {
        this.connectionId = connectionId;
    }

    public Long getInitiatorUserId() {
        return initiatorUserId;
    }

    public void setInitiatorUserId(Long initiatorUserId) {
        this.initiatorUserId = initiatorUserId;
    }

    public Long getRespondentUserId() {
        return respondentUserId;
    }

    public void setRespondentUserId(Long respondentUserId) {
        this.respondentUserId = respondentUserId;
    }

    public DivorceRequestStatus getStatus() {
        return status;
    }

    public void setStatus(DivorceRequestStatus status) {
        this.status = status;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getDeadlineAt() {
        return deadlineAt;
    }

    public void setDeadlineAt(LocalDateTime deadlineAt) {
        this.deadlineAt = deadlineAt;
    }

    public LocalDateTime getResolvedAt() {
        return resolvedAt;
    }

    public void setResolvedAt(LocalDateTime resolvedAt) {
        this.resolvedAt = resolvedAt;
    }
}
