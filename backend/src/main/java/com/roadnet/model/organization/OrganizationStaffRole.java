package com.roadnet.model.organization;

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

/**
 * Lightweight internal RBAC for an Organization. `scopedProviderIds` is null or
 * empty = access to the entire roster; otherwise restricted to the listed managed
 * profiles. Extends the existing user concept (userId references the `users` table)
 * rather than introducing a separate permission system.
 */
@Entity
@Table(name = "organization_staff_roles")
public class OrganizationStaffRole {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long organizationId;

    @Column(nullable = false)
    private Long userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private StaffRole internalRole = StaffRole.STAFF;

    /** null/empty set means the staff member can access the whole roster. */
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "organization_staff_scopes", joinColumns = @JoinColumn(name = "staff_role_id"))
    @Column(name = "provider_profile_id")
    private List<Long> scopedProviderIds = new ArrayList<>();

    @Column(nullable = false, length = 20)
    private String status = "ACTIVE";

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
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

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public StaffRole getInternalRole() {
        return internalRole;
    }

    public void setInternalRole(StaffRole internalRole) {
        this.internalRole = internalRole;
    }

    public List<Long> getScopedProviderIds() {
        return scopedProviderIds;
    }

    public void setScopedProviderIds(List<Long> scopedProviderIds) {
        this.scopedProviderIds = scopedProviderIds;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}