package com.roadnet.model.organization;

import com.roadnet.model.provider.ServiceCategory;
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
@Table(name = "organizations")
public class Organization {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private Long ownerUserId;

    @Column(nullable = false, length = 200)
    private String businessName;

    @Column(length = 30)
    private String businessType;

    @Column(length = 100)
    private String countryOfRegistration;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(length = 500)
    private String logoUrl;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "organization_languages", joinColumns = @JoinColumn(name = "organization_id"))
    @Column(name = "language", length = 50)
    private List<String> languagesSupported = new ArrayList<>();

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "organization_categories", joinColumns = @JoinColumn(name = "organization_id"))
    @Enumerated(EnumType.STRING)
    @Column(name = "category", length = 40)
    private List<ServiceCategory> categoriesOffered = new ArrayList<>();

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private OrganizationStatus status = OrganizationStatus.PENDING_ADMIN_REVIEW;

    /** Set when an admin rejects the application; cleared on approval. */
    @Column(columnDefinition = "TEXT")
    private String rejectionReason;

    /** Cumulative verification tier (Phone → Email → Identity → Community trusted). */
    @Enumerated(EnumType.STRING)
    @Column(length = 30)
    private com.roadnet.model.provider.ProviderVerificationTier verificationLevel =
            com.roadnet.model.provider.ProviderVerificationTier.NONE;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (status == null) {
            status = OrganizationStatus.PENDING_ADMIN_REVIEW;
        }
        if (verificationLevel == null) {
            verificationLevel = com.roadnet.model.provider.ProviderVerificationTier.NONE;
        }
    }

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

    public OrganizationStatus getStatus() {
        return status;
    }

    public void setStatus(OrganizationStatus status) {
        this.status = status;
    }

    public String getRejectionReason() {
        return rejectionReason;
    }

    public void setRejectionReason(String rejectionReason) {
        this.rejectionReason = rejectionReason;
    }

    public com.roadnet.model.provider.ProviderVerificationTier getVerificationLevel() {
        return verificationLevel;
    }

    public void setVerificationLevel(com.roadnet.model.provider.ProviderVerificationTier verificationLevel) {
        this.verificationLevel = verificationLevel;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}