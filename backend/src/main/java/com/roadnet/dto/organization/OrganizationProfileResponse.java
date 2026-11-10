package com.roadnet.dto.organization;

import com.roadnet.model.provider.ServiceCategory;

import java.util.List;

public class OrganizationProfileResponse {

    private Long id;
    private Long ownerUserId;
    private String businessName;
    private String businessType;
    private String countryOfRegistration;
    private String description;
    private String logoUrl;
    private List<String> languagesSupported = List.of();
    private List<ServiceCategory> categoriesOffered = List.of();
    private String status;
    private String createdAt;
    private long managedProfileCount;
    private boolean verified;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getOwnerUserId() {
        return ownerUserId;
    }

    public void setOwnerUserId(Long ownerUserId) {
        this.ownerUserId = ownerUserId;
    }

    public String getBusinessName() {
        return businessName;
    }

    public void setBusinessName(String businessName) {
        this.businessName = businessName;
    }

    public String getBusinessType() {
        return businessType;
    }

    public void setBusinessType(String businessType) {
        this.businessType = businessType;
    }

    public String getCountryOfRegistration() {
        return countryOfRegistration;
    }

    public void setCountryOfRegistration(String countryOfRegistration) {
        this.countryOfRegistration = countryOfRegistration;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getLogoUrl() {
        return logoUrl;
    }

    public void setLogoUrl(String logoUrl) {
        this.logoUrl = logoUrl;
    }

    public List<String> getLanguagesSupported() {
        return languagesSupported;
    }

    public void setLanguagesSupported(List<String> languagesSupported) {
        this.languagesSupported = languagesSupported;
    }

    public List<ServiceCategory> getCategoriesOffered() {
        return categoriesOffered;
    }

    public void setCategoriesOffered(List<ServiceCategory> categoriesOffered) {
        this.categoriesOffered = categoriesOffered;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(String createdAt) {
        this.createdAt = createdAt;
    }

    public long getManagedProfileCount() {
        return managedProfileCount;
    }

    public void setManagedProfileCount(long managedProfileCount) {
        this.managedProfileCount = managedProfileCount;
    }

    public boolean isVerified() {
        return verified;
    }

    public void setVerified(boolean verified) {
        this.verified = verified;
    }
}