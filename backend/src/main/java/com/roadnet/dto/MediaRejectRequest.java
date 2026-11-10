package com.roadnet.dto;

import jakarta.validation.constraints.NotBlank;

public class MediaRejectRequest {

    @NotBlank(message = "reasonCode is required")
    private String reasonCode;

    public String getReasonCode() { return reasonCode; }
    public void setReasonCode(String reasonCode) { this.reasonCode = reasonCode; }
}
