package com.roadnet.dto.organization;

import jakarta.validation.constraints.Size;

public class OrganizationVerificationRequest {

    @Size(max = 500)
    private String businessDocUrl;

    @Size(max = 500)
    private String ownerIdDocUrl;

    @Size(max = 200)
    private String taxIdentifier;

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

    public String getTaxIdentifier() {
        return taxIdentifier;
    }

    public void setTaxIdentifier(String taxIdentifier) {
        this.taxIdentifier = taxIdentifier;
    }
}