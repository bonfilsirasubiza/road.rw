package com.roadnet.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public class ModerateUserRequest {

    @NotBlank(message = "actionType is required")
    private String actionType;

    @NotBlank(message = "reason is required")
    @Size(min = 3, message = "Reason must be at least 3 characters")
    private String reason;

    @Positive
    private Integer durationDays;

    public String getActionType() { return actionType; }
    public void setActionType(String actionType) { this.actionType = actionType; }
    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
    public Integer getDurationDays() { return durationDays; }
    public void setDurationDays(Integer durationDays) { this.durationDays = durationDays; }
}