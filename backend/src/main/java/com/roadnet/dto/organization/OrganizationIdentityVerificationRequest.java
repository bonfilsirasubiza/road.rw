package com.roadnet.dto.organization;

import jakarta.validation.constraints.Size;

/** Optional doc references for `PUT /api/organization/verification/identity`. */
public class OrganizationIdentityVerificationRequest {

    @Size(max = 500)
    private String businessDocUrl;

    @Size(max = 500)
    private String ownerIdDocUrl;

    public String getBusinessDocUrl() {
        return businessDocUrl;
    }

    public void setBusinessDocUrl(String businessDocUrl) {
        this.businessDocUrl = businessDocUrl;
    }

    public String getOwnerIdDocUrl() {
        return ownerIdDocUrl;
    }

    public void setOwnerIdDocUrl(String ownerIdDocUrl) {
        this.ownerIdDocUrl = ownerIdDocUrl;
    }
}