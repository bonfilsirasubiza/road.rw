package com.roadnet.dto.fantasy;

import java.time.LocalDateTime;
import java.util.List;

public record FantasyProfileResponse(
        Long id,
        Long userId,
        String introduction,
        String connectionIntention,
        String explorationReadiness,
        String desiredExperiences,
        String preferredActivities,
        String boundaries,
        String visibility,
        boolean paused,
        boolean active,
        List<String> categorySlugs,
        List<String> interests,
        List<String> boundaryRules,
        int completeness,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
