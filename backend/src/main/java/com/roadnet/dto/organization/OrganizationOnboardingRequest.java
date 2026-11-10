package com.roadnet.dto.organization;

import com.roadnet.model.provider.ServiceCategory;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public class OrganizationOnboardingRequest {

    @NotBlank(message = "Business name is required")
    @Size(max = 200)
    private String businessName;

    @Size(max = 30)
    private String businessType;

    @Size(max = 100)
    private String countryOfRegistration;

    @Size(max = 2000)
    private String description;

    @Size(max = 500)
    private String logoUrl;

    @Size(max = 10)
    private List<String> languagesSupported;

    @NotNull(message = "At least one category is required")
    @Size(min = 1, message = "At least one category must be selected")
    private List<ServiceCategory> categoriesOffered;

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
}