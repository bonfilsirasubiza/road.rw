package com.roadnet.model;

import com.roadnet.model.enums.ManagementStatus;
import com.roadnet.model.enums.ManagementModel;
import com.roadnet.model.enums.OperationalStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import java.time.LocalDateTime;

@Entity
@Table(name = "managed_profile_links", uniqueConstraints = {
        @UniqueConstraint(name = "uq_managed_link_owner_manager",
                columnNames = {"owner_user_id", "manager_user_id"})
})
public class ManagedProfileLink {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "owner_user_id", nullable = false)
    private User owner;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "manager_user_id", nullable = false)
    private User manager;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ManagementStatus status = ManagementStatus.PENDING;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private ManagementModel managementModel = ManagementModel.INDIVIDUAL;

    @Column(nullable = false)
    private LocalDateTime requestedAt;

    @Column
    private LocalDateTime authorizedAt;

    @Column
    private LocalDateTime revokedAt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private OperationalStatus operationalStatus = OperationalStatus.AVAILABLE;

    @Column
    private LocalDateTime expiresAt;

    @Column
    private LocalDateTime lastManagedActionAt;

    @Column(nullable = false)
    private boolean createdByManager = false;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (requestedAt == null) requestedAt = now;
        if (createdAt == null) createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public User getOwner() { return owner; }
    public void setOwner(User owner) { this.owner = owner; }
    public User getManager() { return manager; }
    public void setManager(User manager) { this.manager = manager; }
    public ManagementStatus getStatus() { return status; }
    public void setStatus(ManagementStatus status) { this.status = status; }
    public ManagementModel getManagementModel() { return managementModel; }
    public void setManagementModel(ManagementModel managementModel) { this.managementModel = managementModel; }
    public LocalDateTime getRequestedAt() { return requestedAt; }
    public void setRequestedAt(LocalDateTime requestedAt) { this.requestedAt = requestedAt; }
    public LocalDateTime getAuthorizedAt() { return authorizedAt; }
    public void setAuthorizedAt(LocalDateTime authorizedAt) { this.authorizedAt = authorizedAt; }
    public LocalDateTime getRevokedAt() { return revokedAt; }
    public void setRevokedAt(LocalDateTime revokedAt) { this.revokedAt = revokedAt; }
    public OperationalStatus getOperationalStatus() { return operationalStatus; }
    public void setOperationalStatus(OperationalStatus operationalStatus) {
        if (operationalStatus == null) {
            operationalStatus = OperationalStatus.AVAILABLE;
        }
        this.operationalStatus = operationalStatus;
    }
    public LocalDateTime getExpiresAt() { return expiresAt; }
    public void setExpiresAt(LocalDateTime expiresAt) { this.expiresAt = expiresAt; }
    public LocalDateTime getLastManagedActionAt() { return lastManagedActionAt; }
    public void setLastManagedActionAt(LocalDateTime lastManagedActionAt) {
        this.lastManagedActionAt = lastManagedActionAt;
    }
    public boolean isCreatedByManager() { return createdByManager; }
    public void setCreatedByManager(boolean createdByManager) { this.createdByManager = createdByManager; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
