package com.roadnet.dto;

import java.time.LocalDateTime;

public class AdminActivityLogItem {
    private String module;
    private String action;
    private String description;
    private LocalDateTime createdAt;
    private String status;

    public AdminActivityLogItem() {}

    public AdminActivityLogItem(String module, String action, String description, LocalDateTime createdAt, String status) {
        this.module = module;
        this.action = action;
        this.description = description;
        this.createdAt = createdAt;
        this.status = status;
    }

    public String getModule() { return module; }
    public void setModule(String module) { this.module = module; }
    public String getAction() { return action; }
    public void setAction(String action) { this.action = action; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}