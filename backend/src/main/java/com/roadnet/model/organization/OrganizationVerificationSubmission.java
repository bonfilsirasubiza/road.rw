package com.roadnet.model.organization;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "organization_verification_submissions")
public class OrganizationVerificationSubmission {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long organizationId;

    @Column(length = 500)
    private String businessDocUrl;

    @Column(length = 500)
    private String ownerIdDocUrl;

    @Column(length = 200)
    private String taxIdentifier;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private OrganizationVerificationStatus status = OrganizationVerificationStatus.PENDING;

    @Column(nullable = false, updatable = false)
    private LocalDateTime submittedAt;

    @PrePersist
    protected void onCreate() {
        if (submittedAt == null) {
            submittedAt = LocalDateTime.now();
        }
        if (status == null) {
            status = OrganizationVerificationStatus.PENDING;
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getOrganizationId() {
        return organizationId;
    }

    public void setOrganizationId(Long organizationId) {
        this.organizationId = organizationId;
    }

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

    public OrganizationVerificationStatus getStatus() {
        return status;
    }

    public void setStatus(OrganizationVerificationStatus status) {
        this.status = status;
    }

    public LocalDateTime getSubmittedAt() {
        return submittedAt;
    }

    public void setSubmittedAt(LocalDateTime submittedAt) {
        this.submittedAt = submittedAt;
    }
}