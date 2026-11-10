package com.roadnet.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import com.roadnet.model.enums.ReportStatus;

import java.time.LocalDateTime;

@Entity
@Table(name = "reports")
public class Report {

    public enum ReportType { USER, MOMENT, MESSAGE, FANTASY_EXPERIENCE, FANTASY_INVITATION }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long reporterId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private ReportType type;

    @Column(nullable = false)
    private Long targetId;

    @Column(nullable = false, length = 200)
    private String reason;

    @Column(length = 1000)
    private String details;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ReportStatus status = ReportStatus.NEW;

    /**
     * When this report reached {@link ReportStatus#RESOLVED}. Null while the
     * report is still open. Kept distinct from {@code createdAt} because the
     * public "resolved in the last 7 days" figure must count when moderation
     * finished, not when the report arrived.
     */
    @Column
    private LocalDateTime resolvedAt;

    public Report() {
    }

    public Report(Long reporterId, ReportType type, Long targetId, String reason) {
        this.reporterId = reporterId;
        this.type = type;
        this.targetId = targetId;
        this.reason = reason;
    }

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getReporterId() { return reporterId; }
    public void setReporterId(Long reporterId) { this.reporterId = reporterId; }
    public ReportType getType() { return type; }
    public void setType(ReportType type) { this.type = type; }
    public Long getTargetId() { return targetId; }
    public void setTargetId(Long targetId) { this.targetId = targetId; }
    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
    public String getDetails() { return details; }
    public void setDetails(String details) { this.details = details; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public ReportStatus getStatus() { return status; }
    public void setStatus(ReportStatus status) { this.status = status; }
    public LocalDateTime getResolvedAt() { return resolvedAt; }
    public void setResolvedAt(LocalDateTime resolvedAt) { this.resolvedAt = resolvedAt; }

    /**
     * Records that moderation has dealt with this report.
     *
     * <p>Idempotent by design: re-running the same action on an
     * already-resolved report keeps the original resolution time, so the
     * "resolved in the last 7 days" counter cannot be pushed forward (or
     * inflated) by a second action against the same report.
     *
     * @return true if this call is what transitioned the report
     */
    public boolean markResolved(LocalDateTime at) {
        if (status == ReportStatus.RESOLVED) {
            return false;
        }
        status = ReportStatus.RESOLVED;
        resolvedAt = at != null ? at : LocalDateTime.now();
        return true;
    }
}
