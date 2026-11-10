package com.roadnet.dto.fantasy;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

/**
 * Body for creating or updating a Fantasy Centre experience idea.
 *
 * <p>Budget figures are optional FRW <em>estimates</em>, never a price. There is
 * no payment, booking or escrow anywhere in this flow.
 *
 * @param saveAndPublish when true on create, the idea is submitted straight to
 *                       PUBLISHED (or PENDING_REVIEW if its category requires
 *                       approval) instead of staying a DRAFT
 */
public record FantasyExperienceRequest(
        @NotBlank(message = "Title is required")
        @Size(max = 120, message = "Keep the title to 120 characters or fewer")
        String title,

        @NotBlank(message = "Description is required")
        @Size(max = 4000, message = "Keep the description to 4000 characters or fewer")
        String description,

        @NotBlank(message = "Intended outcome is required")
        @Size(max = 300, message = "Keep the intended outcome to 300 characters or fewer")
        String intendedOutcome,

        @NotBlank(message = "Category is required")
        String categorySlug,

        @NotNull(message = "Participation type is required")
        String participationType,

        @Min(value = 1, message = "Maximum participants must be at least 1")
        @Max(value = 500, message = "Maximum participants cannot exceed 500")
        Integer maxParticipants,

        String interestPolicy,

        @Size(max = 100)
        String locationCity,

        @Size(max = 100)
        String locationRegion,

        @Min(value = 0, message = "Budget estimates cannot be negative")
        Integer budgetMinFrw,

        @Min(value = 0, message = "Budget estimates cannot be negative")
        Integer budgetMaxFrw,

        LocalDate availabilityStart,

        LocalDate availabilityEnd,

        @Size(max = 200)
        String availabilityNote,

        @NotNull(message = "Visibility is required")
        String visibility,

        @Size(max = 500)
        String coverImageUrl,

        @Size(max = 160)
        String coverImageAlt,

        @Size(max = 10, message = "Use up to 10 tags")
        List<@Size(max = 40) String> tags,

        Boolean saveAndPublish
) {}
