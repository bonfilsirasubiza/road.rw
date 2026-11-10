package com.roadnet.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class BulkActionRequest {

    @NotNull
    @Size(min = 1, message = "At least one userId is required")
    private java.util.List<Long> userIds;

    @NotBlank(message = "action is required")
    private String action;

    public java.util.List<Long> getUserIds() {
        return userIds;
    }

    public void setUserIds(java.util.List<Long> userIds) {
        this.userIds = userIds;
    }

    public String getAction() {
        return action;
    }

    public void setAction(String action) {
        this.action = action;
    }
}