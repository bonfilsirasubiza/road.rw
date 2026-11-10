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
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * A Fantasy Centre experience idea.
 *
 * <p>This is an <em>idea and invitation</em>, not a product. There is no price,
 * booking or payment. {@code budgetMinFrw}/{@code budgetMaxFrw} are optional
 * planning estimates in FRW and must always be labelled "estimated, not a
 * price" wherever they are shown.
 *
 * <p>Lifecycle: {@code DRAFT -> PENDING_REVIEW (only when the category requires
 * approval) -> PUBLISHED}, plus {@code REJECTED} and {@code REMOVED} (moderator
 * action, with a reason) and {@code ARCHIVED} (owner). User content is never
 * hard-deleted: {@code deletedAt} marks a soft delete.
 */
@Entity
@Table(name = "fantasy_experiences")
public class FantasyExperience {

    public enum FantasyVisibility { PRIVATE, CONNECTIONS, PUBLIC }
    public enum FantasyStatus { DRAFT, PENDING_REVIEW, PUBLISHED, REJECTED, ARCHIVED, REMOVED }
    public enum FantasyParticipationType { SOLO, ONE_TO_ONE, COUPLE, SMALL_GROUP }
    public enum FantasyInterestPolicy { ANY_VERIFIED_ADULT, CONNECTIONS_ONLY }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "owner_id", nullable = false)
    private Long ownerId;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "category_id")
    private FantasyCategory category;

    @Column(nullable = false, length = 120)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(name = "intended_outcome", nullable = false, length = 300)
    private String intendedOutcome;

    @Enumerated(EnumType.STRING)
    @Column(name = "participation_type", nullable = false, length = 20)
    private FantasyParticipationType participationType = FantasyParticipationType.ONE_TO_ONE;

    @Column(name = "max_participants")
    private Integer maxParticipants;

    @Enumerated(EnumType.STRING)
    @Column(name = "interest_policy", nullable = false, length = 20)
    private FantasyInterestPolicy interestPolicy = FantasyInterestPolicy.ANY_VERIFIED_ADULT;

    @Column(name = "location_city", length = 100)
    private String locationCity;

    @Column(name = "location_region", length = 100)
    private String locationRegion;

    @Column(name = "budget_min_frw")
    private Integer budgetMinFrw;

    @Column(name = "budget_max_frw")
    private Integer budgetMaxFrw;

    @Column(name = "availability_start")
    private LocalDate availabilityStart;

    @Column(name = "availability_end")
    private LocalDate availabilityEnd;

    @Column(name = "availability_note", length = 200)
    private String availabilityNote;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private FantasyVisibility visibility = FantasyVisibility.CONNECTIONS;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private FantasyStatus status = FantasyStatus.DRAFT;

    @Column(name = "cover_image_url", length = 500)
    private String coverImageUrl;

    @Column(name = "cover_image_alt", length = 160)
    private String coverImageAlt;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "fantasy_experience_tags",
            joinColumns = @JoinColumn(name = "experience_id"))
    @Column(name = "tag", length = 40)
    private List<String> tags = new ArrayList<>();

    @Column(name = "reviewed_by_admin_id")
    private Long reviewedByAdminId;

    @Column(name = "reviewed_at")
    private LocalDateTime reviewedAt;

    @Column(name = "moderation_reason", length = 500)
    private String moderationReason;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @Column(name = "deleted_at")
    private LocalDateTime deletedAt;

    @Version
    @Column(nullable = false)
    private Long version = 0L;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) { createdAt = LocalDateTime.now(); }
        updatedAt = createdAt;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    /** True when this idea is live and visible in the catalogue at all. */
    public boolean isLive() {
        return status == FantasyStatus.PUBLISHED && deletedAt == null;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getOwnerId() { return ownerId; }
    public void setOwnerId(Long ownerId) { this.ownerId = ownerId; }
    public FantasyCategory getCategory() { return category; }
    public void setCategory(FantasyCategory category) { this.category = category; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getIntendedOutcome() { return intendedOutcome; }
    public void setIntendedOutcome(String intendedOutcome) { this.intendedOutcome = intendedOutcome; }
    public FantasyParticipationType getParticipationType() { return participationType; }
    public void setParticipationType(FantasyParticipationType participationType) { this.participationType = participationType; }
    public Integer getMaxParticipants() { return maxParticipants; }
    public void setMaxParticipants(Integer maxParticipants) { this.maxParticipants = maxParticipants; }
    public FantasyInterestPolicy getInterestPolicy() { return interestPolicy; }
    public void setInterestPolicy(FantasyInterestPolicy interestPolicy) { this.interestPolicy = interestPolicy; }
    public String getLocationCity() { return locationCity; }
    public void setLocationCity(String locationCity) { this.locationCity = locationCity; }
    public String getLocationRegion() { return locationRegion; }
    public void setLocationRegion(String locationRegion) { this.locationRegion = locationRegion; }
    public Integer getBudgetMinFrw() { return budgetMinFrw; }
    public void setBudgetMinFrw(Integer budgetMinFrw) { this.budgetMinFrw = budgetMinFrw; }
    public Integer getBudgetMaxFrw() { return budgetMaxFrw; }
    public void setBudgetMaxFrw(Integer budgetMaxFrw) { this.budgetMaxFrw = budgetMaxFrw; }
    public LocalDate getAvailabilityStart() { return availabilityStart; }
    public void setAvailabilityStart(LocalDate availabilityStart) { this.availabilityStart = availabilityStart; }
    public LocalDate getAvailabilityEnd() { return availabilityEnd; }
    public void setAvailabilityEnd(LocalDate availabilityEnd) { this.availabilityEnd = availabilityEnd; }
    public String getAvailabilityNote() { return availabilityNote; }
    public void setAvailabilityNote(String availabilityNote) { this.availabilityNote = availabilityNote; }
    public FantasyVisibility getVisibility() { return visibility; }
    public void setVisibility(FantasyVisibility visibility) { this.visibility = visibility; }
    public FantasyStatus getStatus() { return status; }
    public void setStatus(FantasyStatus status) { this.status = status; }
    public String getCoverImageUrl() { return coverImageUrl; }
    public void setCoverImageUrl(String coverImageUrl) { this.coverImageUrl = coverImageUrl; }
    public String getCoverImageAlt() { return coverImageAlt; }
    public void setCoverImageAlt(String coverImageAlt) { this.coverImageAlt = coverImageAlt; }
    public List<String> getTags() { return tags; }
    public void setTags(List<String> tags) { this.tags = tags; }
    public Long getReviewedByAdminId() { return reviewedByAdminId; }
    public void setReviewedByAdminId(Long reviewedByAdminId) { this.reviewedByAdminId = reviewedByAdminId; }
    public LocalDateTime getReviewedAt() { return reviewedAt; }
    public void setReviewedAt(LocalDateTime reviewedAt) { this.reviewedAt = reviewedAt; }
    public String getModerationReason() { return moderationReason; }
    public void setModerationReason(String moderationReason) { this.moderationReason = moderationReason; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
    public LocalDateTime getDeletedAt() { return deletedAt; }
    public void setDeletedAt(LocalDateTime deletedAt) { this.deletedAt = deletedAt; }
    public Long getVersion() { return version; }
    public void setVersion(Long version) { this.version = version; }
}
