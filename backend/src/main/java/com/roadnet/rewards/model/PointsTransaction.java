package com.roadnet.rewards.model;

import com.roadnet.model.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "points_transactions")
public class PointsTransaction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private PointsAction action;

    @Column(nullable = false)
    private int value;

    @Column(length = 255)
    private String reason;

    @Column(length = 40)
    private String refType;

    @Column
    private Long refId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private com.roadnet.model.enums.TransactionStatus status = com.roadnet.model.enums.TransactionStatus.COMPLETED;

    @Column(nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public PointsTransaction() {}

    public PointsTransaction(User user, PointsAction action, int value, String reason, String refType, Long refId) {
        this.user = user;
        this.action = action;
        this.value = value;
        this.reason = reason;
        this.refType = refType;
        this.refId = refId;
    }

    public Long getId() { return id; }
    public User getUser() { return user; }
    public PointsAction getAction() { return action; }
    public int getValue() { return value; }
    public String getReason() { return reason; }
    public String getRefType() { return refType; }
    public Long getRefId() { return refId; }
    public com.roadnet.model.enums.TransactionStatus getStatus() { return status; }
    public LocalDateTime getCreatedAt() { return createdAt; }

    public void setUser(User user) { this.user = user; }
    public void setAction(PointsAction action) { this.action = action; }
    public void setValue(int value) { this.value = value; }
    public void setReason(String reason) { this.reason = reason; }
    public void setStatus(com.roadnet.model.enums.TransactionStatus status) { this.status = status; }
}