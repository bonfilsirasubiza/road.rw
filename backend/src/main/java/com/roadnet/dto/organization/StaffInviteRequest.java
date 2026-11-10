package com.roadnet.dto.organization;

import java.util.List;

public class StaffInviteRequest {

    private String email;
    private String displayName;
    private String internalRole;
    private String password;
    private List<Long> scopedProviderIds;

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

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public List<Long> getScopedProviderIds() {
        return scopedProviderIds;
    }

    public void setScopedProviderIds(List<Long> scopedProviderIds) {
        this.scopedProviderIds = scopedProviderIds;
    }
}