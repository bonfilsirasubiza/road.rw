package com.roadnet.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class GeoModeRequest {

    @NotBlank(message = "mode is required")
    private String mode;

    @NotNull(message = "enabled is required")
    private Boolean enabled;

    private Long scopeRegionId;

    public String getMode() { return mode; }
    public void setMode(String mode) { this.mode = mode; }
    public Boolean getEnabled() { return enabled; }
    public void setEnabled(Boolean enabled) { this.enabled = enabled; }
    public Long getScopeRegionId() { return scopeRegionId; }
    public void setScopeRegionId(Long scopeRegionId) { this.scopeRegionId = scopeRegionId; }
}
