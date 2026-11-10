package com.roadnet.dto.organization;

import com.roadnet.model.provider.ProviderType;
import com.roadnet.model.provider.ServiceCategory;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public class ManagedProfileCreateRequest {

    @NotNull(message = "Provider type is required")
    private ProviderType providerType;

    @Size(max = 200)
    private String businessName;

    @Size(max = 100)
    private String country;

    @Size(max = 100)
    private String city;

    @Size(max = 100)
    private String region;

    @Size(max = 10)
    private List<String> languages;

    @Size(max = 2000)
    private String bio;

    @NotNull(message = "At least one category is required")
    @Size(min = 1, message = "At least one category must be selected")
    private List<ServiceCategory> categoriesOffered;

    /** Managed profile display name; a generated one is used if blank. */
    @Size(max = 120)
    private String displayName;

    /** Optional login email for the managed profile. If omitted, a generated one is created. */
    @Size(max = 255)
    private String email;

    public ProviderType getProviderType() {
        return providerType;
    }

    public void setProviderType(ProviderType providerType) {
        this.providerType = providerType;
    }

    public String getBusinessName() {
        return businessName;
    }

    public void setBusinessName(String businessName) {
        this.businessName = businessName;
    }

    public String getCountry() {
        return country;
    }

    public void setCountry(String country) {
        this.country = country;
    }

    public String getCity() {
        return city;
    }

    public void setCity(String city) {
        this.city = city;
    }

    public String getRegion() {
        return region;
    }

    public void setRegion(String region) {
        this.region = region;
    }

    public List<String> getLanguages() {
        return languages;
    }

    public void setLanguages(List<String> languages) {
        this.languages = languages;
    }

    public String getBio() {
        return bio;
    }

    public void setBio(String bio) {
        this.bio = bio;
    }

    public List<ServiceCategory> getCategoriesOffered() {
        return categoriesOffered;
    }

    public void setCategoriesOffered(List<ServiceCategory> categoriesOffered) {
        this.categoriesOffered = categoriesOffered;
    }

    public String getDisplayName() {
        return displayName;
    }

    public void setDisplayName(String displayName) {
        this.displayName = displayName;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }
}