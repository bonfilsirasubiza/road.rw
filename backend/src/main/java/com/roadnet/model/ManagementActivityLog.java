package com.roadnet.model;

import com.roadnet.model.enums.ManagementPermissionType;
import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "management_activity_log")
public class ManagementActivityLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "managed_profile_link_id", nullable = false)
    private ManagedProfileLink managedProfileLink;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "actor_user_id", nullable = false)
    private User actor;

    @Column(nullable = false, length = 60)
    private String action;

    @Column(nullable = false)
    private Long targetProfileId;

    @Column(columnDefinition = "text")
    private String previousValue;

    @Column(columnDefinition = "text")
    private String newValue;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private ManagementPermissionType permissionUsed;

    @Column(nullable = false)
    private LocalDateTime timestamp;

    @PrePersist
    protected void onCreate() {
        if (timestamp == null) timestamp = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public ManagedProfileLink getManagedProfileLink() { return managedProfileLink; }
    public void setManagedProfileLink(ManagedProfileLink managedProfileLink) { this.managedProfileLink = managedProfileLink; }
    public User getActor() { return actor; }
    public void setActor(User actor) { this.actor = actor; }
    public String getAction() { return action; }
    public void setAction(String action) { this.action = action; }
    public Long getTargetProfileId() { return targetProfileId; }
    public void setTargetProfileId(Long targetProfileId) { this.targetProfileId = targetProfileId; }
    public String getPreviousValue() { return previousValue; }
    public void setPreviousValue(String previousValue) { this.previousValue = previousValue; }
    public String getNewValue() { return newValue; }
    public void setNewValue(String newValue) { this.newValue = newValue; }
    public ManagementPermissionType getPermissionUsed() { return permissionUsed; }
    public void setPermissionUsed(ManagementPermissionType permissionUsed) { this.permissionUsed = permissionUsed; }
    public LocalDateTime getTimestamp() { return timestamp; }
    public void setTimestamp(LocalDateTime timestamp) { this.timestamp = timestamp; }
}
