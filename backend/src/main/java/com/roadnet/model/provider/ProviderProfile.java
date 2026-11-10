package com.roadnet.model.provider;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "provider_profiles")
public class ProviderProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private Long userId;

    /** Nullable: null = standalone provider; set = managed profile under an Organization/agency. */
    @Column(nullable = true)
    private Long organizationId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ProviderType providerType;

    @Column(length = 200)
    private String businessName;

    @Column(length = 100)
    private String country;

    @Column(length = 100)
    private String city;

    @Column(length = 100)
    private String region;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "provider_languages", joinColumns = @JoinColumn(name = "provider_profile_id"))
    @Column(name = "language", length = 50)
    private List<String> languages = new ArrayList<>();

    @Column(columnDefinition = "TEXT")
    private String bio;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "provider_categories", joinColumns = @JoinColumn(name = "provider_profile_id"))
    @Enumerated(EnumType.STRING)
    @Column(name = "category", length = 40)
    private List<ServiceCategory> categoriesOffered = new ArrayList<>();

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private ProviderStatus status = ProviderStatus.PENDING_ADMIN_REVIEW;

    /** Set when an admin rejects the application; cleared on approval. */
    @Column(columnDefinition = "TEXT")
    private String rejectionReason;

    /** Cumulative verification tier (Phone → Email → Identity → Community trusted). */
    @Enumerated(EnumType.STRING)
    @Column(length = 30)
    private ProviderVerificationTier verificationLevel = ProviderVerificationTier.NONE;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (status == null) {
            status = ProviderStatus.PENDING_ADMIN_REVIEW;
        }
        if (verificationLevel == null) {
            verificationLevel = ProviderVerificationTier.NONE;
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public Long getOrganizationId() {
        return organizationId;
    }

    public void setOrganizationId(Long organizationId) {
        this.organizationId = organizationId;
    }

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

    public ProviderStatus getStatus() {
        return status;
    }

    public void setStatus(ProviderStatus status) {
        this.status = status;
    }

    public String getRejectionReason() {
        return rejectionReason;
    }

    public void setRejectionReason(String rejectionReason) {
        this.rejectionReason = rejectionReason;
    }

    public ProviderVerificationTier getVerificationLevel() {
        return verificationLevel;
    }

    public void setVerificationLevel(ProviderVerificationTier verificationLevel) {
        this.verificationLevel = verificationLevel;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}