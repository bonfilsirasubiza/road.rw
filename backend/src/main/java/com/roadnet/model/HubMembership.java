package com.roadnet.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import java.time.LocalDateTime;

/**
 * An explicit membership in a named city hub (ROAD KIGALI, ROAD HUYE, ...).
 *
 * <p>Hubs are not entities — a hub is a city name that aggregates people,
 * events and businesses. This row is what makes "Join" real: it survives a
 * refresh and contributes to the hub's member count, independently of whether
 * the user happens to live in that city.
 */
@Entity
@Table(name = "hub_memberships",
        uniqueConstraints = @UniqueConstraint(
                name = "uq_hub_memberships_user_city",
                columnNames = {"user_id", "city"}))
public class HubMembership {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(nullable = false, length = 120)
    private String city;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) { createdAt = LocalDateTime.now(); }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
