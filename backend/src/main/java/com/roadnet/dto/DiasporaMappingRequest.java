package com.roadnet.dto;

import jakarta.validation.constraints.NotNull;

public class DiasporaMappingRequest {

    @NotNull(message = "originCountryId is required")
    private Long originCountryId;

    @NotNull(message = "residenceCountryId is required")
    private Long residenceCountryId;

    public Long getOriginCountryId() { return originCountryId; }
    public void setOriginCountryId(Long originCountryId) { this.originCountryId = originCountryId; }
    public Long getResidenceCountryId() { return residenceCountryId; }
    public void setResidenceCountryId(Long residenceCountryId) { this.residenceCountryId = residenceCountryId; }
}
