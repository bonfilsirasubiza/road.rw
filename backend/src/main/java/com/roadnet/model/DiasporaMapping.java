package com.roadnet.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "diaspora_mappings")
public class DiasporaMapping {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "origin_country_id", nullable = false)
    private Long originCountryId;

    @Column(name = "residence_country_id", nullable = false)
    private Long residenceCountryId;

    @Column(nullable = false)
    private boolean active = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) { createdAt = LocalDateTime.now(); }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getOriginCountryId() { return originCountryId; }
    public void setOriginCountryId(Long originCountryId) { this.originCountryId = originCountryId; }
    public Long getResidenceCountryId() { return residenceCountryId; }
    public void setResidenceCountryId(Long residenceCountryId) { this.residenceCountryId = residenceCountryId; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
