package com.roadnet.dto.fantasy;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * An experience idea as returned to the client. Never exposes the entity.
 *
 * <p>{@code budgetMinFrw}/{@code budgetMaxFrw} are optional FRW estimates — the
 * UI must label them "estimated, not a price". {@code saved}/{@code interested}
 * are always scoped to the calling viewer.
 */
public record FantasyExperienceResponse(
        Long id,
        String categorySlug,
        String categoryName,
        boolean categoryRequiresApproval,
        String title,
        String description,
        String intendedOutcome,
        String participationType,
        Integer maxParticipants,
        String interestPolicy,
        String locationCity,
        String locationRegion,
        Integer budgetMinFrw,
        Integer budgetMaxFrw,
        LocalDate availabilityStart,
        LocalDate availabilityEnd,
        String availabilityNote,
        String visibility,
        String status,
        String coverImageUrl,
        String coverImageAlt,
        List<String> tags,
        Long ownerId,
        String ownerName,
        boolean isOwner,
        boolean saved,
        boolean interested,
        long interestCount,
        boolean canEdit,
        boolean canInvite,
        String moderationReason,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
