package com.roadnet.dto.organization;

import java.util.List;

public class StaffMemberResponse {

    private Long roleId;
    private Long userId;
    private String email;
    private String displayName;
    private String internalRole;
    private String status;
    private List<Long> scopedProviderIds;
    private long scopedProfileCount;
    private List<String> assignedProfileNames;

    public Long getRoleId() {
        return roleId;
    }

    public void setRoleId(Long roleId) {
        this.roleId = roleId;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getDisplayName() {
        return displayName;
    }

    public void setDisplayName(String displayName) {
        this.displayName = displayName;
    }

    public String getInternalRole() {
        return internalRole;
    }

    public void setInternalRole(String internalRole) {
        this.internalRole = internalRole;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public List<Long> getScopedProviderIds() {
        return scopedProviderIds;
    }

    public void setScopedProviderIds(List<Long> scopedProviderIds) {
        this.scopedProviderIds = scopedProviderIds;
    }

    public long getScopedProfileCount() {
        return scopedProfileCount;
    }

    public void setScopedProfileCount(long scopedProfileCount) {
        this.scopedProfileCount = scopedProfileCount;
    }

    public List<String> getAssignedProfileNames() {
        return assignedProfileNames;
    }

    public void setAssignedProfileNames(List<String> assignedProfileNames) {
        this.assignedProfileNames = assignedProfileNames;
    }
}