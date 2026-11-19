package com.roadnet.model.fantasy;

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
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * A member's Fantasy Centre profile: the voluntary, consent-first context used
 * for discovery and explainable matching.
 *
 * <p>Privacy defaults to {@link FantasyProfileVisibility#PRIVATE}. A profile is
 * only considered by the matching engine when it is active, not paused and its
 * owner is an eligible adult.
 */
@Entity
@Table(name = "fantasy_profiles")
public class FantasyProfile {

    public enum FantasyProfileVisibility { PRIVATE, SELECTED, MATCHED, PUBLIC }
    public enum ExplorationReadiness { CURIOUS, EXPLORING, READY, NOT_LOOKING }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false, unique = true)
    private Long userId;

    @Column(length = 1500)
    private String introduction;

    @Column(name = "connection_intention", length = 60)
    private String connectionIntention;

    @Enumerated(EnumType.STRING)
    @Column(name = "exploration_readiness", nullable = false, length = 30)
    private ExplorationReadiness explorationReadiness = ExplorationReadiness.CURIOUS;

    @Column(name = "desired_experiences", columnDefinition = "TEXT")
    private String desiredExperiences;

    @Column(name = "preferred_activities", columnDefinition = "TEXT")
    private String preferredActivities;

    @Column(columnDefinition = "TEXT")
    private String boundaries;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private FantasyProfileVisibility visibility = FantasyProfileVisibility.PRIVATE;

    @Column(nullable = false)
    private boolean paused = false;

    @Column(nullable = false)
    private boolean active = true;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "fantasy_profile_categories", joinColumns = @JoinColumn(name = "profile_id"))
    @Column(name = "category_slug", length = 60)
    private List<String> categorySlugs = new ArrayList<>();

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "fantasy_profile_interests", joinColumns = @JoinColumn(name = "profile_id"))
    @Column(name = "interest", length = 60)
    private List<String> interests = new ArrayList<>();

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "fantasy_profile_boundaries", joinColumns = @JoinColumn(name = "profile_id"))
    @Column(name = "boundary", length = 160)
    private List<String> boundaryRules = new ArrayList<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @Version
    @Column(nullable = false)
    private Long version = 0L;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public String getIntroduction() { return introduction; }
    public void setIntroduction(String introduction) { this.introduction = introduction; }
    public String getConnectionIntention() { return connectionIntention; }
    public void setConnectionIntention(String connectionIntention) { this.connectionIntention = connectionIntention; }
    public ExplorationReadiness getExplorationReadiness() { return explorationReadiness; }
    public void setExplorationReadiness(ExplorationReadiness explorationReadiness) { this.explorationReadiness = explorationReadiness; }
    public String getDesiredExperiences() { return desiredExperiences; }
    public void setDesiredExperiences(String desiredExperiences) { this.desiredExperiences = desiredExperiences; }
    public String getPreferredActivities() { return preferredActivities; }
    public void setPreferredActivities(String preferredActivities) { this.preferredActivities = preferredActivities; }
    public String getBoundaries() { return boundaries; }
    public void setBoundaries(String boundaries) { this.boundaries = boundaries; }
    public FantasyProfileVisibility getVisibility() { return visibility; }
    public void setVisibility(FantasyProfileVisibility visibility) { this.visibility = visibility; }
    public boolean isPaused() { return paused; }
    public void setPaused(boolean paused) { this.paused = paused; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public List<String> getCategorySlugs() { return categorySlugs; }
    public void setCategorySlugs(List<String> categorySlugs) { this.categorySlugs = categorySlugs == null ? new ArrayList<>() : new ArrayList<>(categorySlugs); }
    public List<String> getInterests() { return interests; }
    public void setInterests(List<String> interests) { this.interests = interests == null ? new ArrayList<>() : new ArrayList<>(interests); }
    public List<String> getBoundaryRules() { return boundaryRules; }
    public void setBoundaryRules(List<String> boundaryRules) { this.boundaryRules = boundaryRules == null ? new ArrayList<>() : new ArrayList<>(boundaryRules); }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
    public Long getVersion() { return version; }
    public void setVersion(Long version) { this.version = version; }
}
