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
@Table(name = "reputation_badges")
public class ReputationBadge {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private BadgeType badgeType;

    @Column(nullable = false)
    private int level;

    @Column(nullable = false)
    private LocalDateTime earnedAt = LocalDateTime.now();

    public Long getId() { return id; }
    public User getUser() { return user; }
    public BadgeType getBadgeType() { return badgeType; }
    public int getLevel() { return level; }
    public LocalDateTime getEarnedAt() { return earnedAt; }

    public void setUser(User user) { this.user = user; }
    public void setBadgeType(BadgeType badgeType) { this.badgeType = badgeType; }
    public void setLevel(int level) { this.level = level; }
    public void setEarnedAt(LocalDateTime earnedAt) { this.earnedAt = earnedAt; }
}