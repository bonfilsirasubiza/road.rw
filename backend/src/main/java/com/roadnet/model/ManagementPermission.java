package com.roadnet.model;

import jakarta.persistence.*;
import com.roadnet.model.enums.ManagementPermissionType     ;
import java.time.LocalDateTime;

@Entity
@Table(name = "management_permissions")
public class ManagementPermission {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "managed_profile_link_id", nullable = false)
    private ManagedProfileLink managedProfileLink;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private ManagementPermissionType permissionType;

    @Column(nullable = false)
    private LocalDateTime grantedAt;

    @Column
    private LocalDateTime revokedAt;

    @PrePersist
    protected void onCreate() {
        if (grantedAt == null) grantedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public ManagedProfileLink getManagedProfileLink() { return managedProfileLink; }
    public void setManagedProfileLink(ManagedProfileLink managedProfileLink) { this.managedProfileLink = managedProfileLink; }
    public ManagementPermissionType getPermissionType() { return permissionType; }
    public void setPermissionType(ManagementPermissionType permissionType) { this.permissionType = permissionType; }
    public LocalDateTime getGrantedAt() { return grantedAt; }
    public void setGrantedAt(LocalDateTime grantedAt) { this.grantedAt = grantedAt; }
    public LocalDateTime getRevokedAt() { return revokedAt; }
    public void setRevokedAt(LocalDateTime revokedAt) { this.revokedAt = revokedAt; }
}
