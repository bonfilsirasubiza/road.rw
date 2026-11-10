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
@Table(name = "boosts")
public class Boost {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private BoostType type;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private BoostStatus status = BoostStatus.ACTIVE;

    @Column(nullable = false)
    private LocalDateTime startsAt = LocalDateTime.now();

    @Column(nullable = false)
    private LocalDateTime endsAt;

    public Long getId() { return id; }
    public User getUser() { return user; }
    public BoostType getType() { return type; }
    public BoostStatus getStatus() { return status; }
    public LocalDateTime getStartsAt() { return startsAt; }
    public LocalDateTime getEndsAt() { return endsAt; }

    public void setUser(User user) { this.user = user; }
    public void setType(BoostType type) { this.type = type; }
    public void setStatus(BoostStatus status) { this.status = status; }
    public void setStartsAt(LocalDateTime startsAt) { this.startsAt = startsAt; }
    public void setEndsAt(LocalDateTime endsAt) { this.endsAt = endsAt; }
}