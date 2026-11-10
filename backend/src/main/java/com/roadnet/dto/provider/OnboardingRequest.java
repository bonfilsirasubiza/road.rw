package com.roadnet.dto.provider;

import com.roadnet.model.provider.ProviderType;
import com.roadnet.model.provider.ServiceCategory;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public class OnboardingRequest {

    @NotNull(message = "Provider type is required")
    private ProviderType providerType;

    @Size(max = 200, message = "Business name must be at most 200 characters")
    private String businessName;

    @Size(max = 100, message = "Country must be at most 100 characters")
    private String country;

    @Size(max = 100, message = "City must be at most 100 characters")
    private String city;

    @Size(max = 100, message = "Region must be at most 100 characters")
    private String region;

    @Size(max = 10, message = "At most 10 languages")
    private List<String> languages;

    @Size(max = 2000, message = "Bio must be at most 2000 characters")
    private String bio;

    @NotNull(message = "At least one category is required")
    @Size(min = 1, message = "At least one category must be selected")
    private List<ServiceCategory> categoriesOffered;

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
}