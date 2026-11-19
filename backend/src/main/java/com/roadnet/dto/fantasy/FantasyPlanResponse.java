package com.roadnet.dto.fantasy;

import java.time.LocalDateTime;

public record FantasyPlanResponse(
        Long id,
        Long partnerUserId,
        String partnerName,
        Long experienceId,
        String experienceTitle,
        String title,
        String notes,
        String location,
        LocalDateTime scheduledAt,
        String status,
        boolean consentConfirmed,
        boolean safetyCheckConfirmed,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
