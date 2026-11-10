package com.roadnet.model;

import com.roadnet.model.enums.UserSubscriptionStatus;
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

@Entity
@Table(name = "user_subscriptions")
public class UserSubscription {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long userId;

    @Column(nullable = false)
    private Long planId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private UserSubscriptionStatus status = UserSubscriptionStatus.ACTIVE;

    @Column(nullable = false, updatable = false)
    private LocalDateTime startedAt;

    @Column
    private LocalDateTime renewsAt;

    @Column(nullable = false, length = 20)
    private String source = "PURCHASED";

    @PrePersist
    protected void onCreate() {
        if (startedAt == null) { startedAt = LocalDateTime.now(); }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public Long getPlanId() { return planId; }
    public void setPlanId(Long planId) { this.planId = planId; }
    public UserSubscriptionStatus getStatus() { return status; }
    public void setStatus(UserSubscriptionStatus status) { this.status = status; }
    public LocalDateTime getStartedAt() { return startedAt; }
    public void setStartedAt(LocalDateTime startedAt) { this.startedAt = startedAt; }
    public LocalDateTime getRenewsAt() { return renewsAt; }
    public void setRenewsAt(LocalDateTime renewsAt) { this.renewsAt = renewsAt; }
    public String getSource() { return source; }
    public void setSource(String source) { this.source = source; }
}
