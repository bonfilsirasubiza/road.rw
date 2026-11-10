package com.roadnet.model;

import com.roadnet.model.enums.GeoMatchMode;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(name = "geo_match_mode_config",
       uniqueConstraints = @UniqueConstraint(columnNames = {"mode", "scope_region_id"}))
public class GeoMatchModeConfig {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private GeoMatchMode mode;

    @Column(nullable = false)
    private boolean enabled = true;

    @Column(name = "scope_region_id")
    private Long scopeRegionId;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public GeoMatchMode getMode() { return mode; }
    public void setMode(GeoMatchMode mode) { this.mode = mode; }
    public boolean isEnabled() { return enabled; }
    public void setEnabled(boolean enabled) { this.enabled = enabled; }
    public Long getScopeRegionId() { return scopeRegionId; }
    public void setScopeRegionId(Long scopeRegionId) { this.scopeRegionId = scopeRegionId; }
}
