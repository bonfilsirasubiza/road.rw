package com.roadnet.dto.fantasy;

import jakarta.validation.constraints.Size;

import java.util.List;

/** Body for creating or updating a member's Fantasy Centre profile. */
public record FantasyProfileRequest(
        @Size(max = 1500) String introduction,
        @Size(max = 60) String connectionIntention,
        String explorationReadiness,
        @Size(max = 2000) String desiredExperiences,
        @Size(max = 2000) String preferredActivities,
        @Size(max = 2000) String boundaries,
        String visibility,
        List<@Size(max = 60) String> categorySlugs,
        List<@Size(max = 60) String> interests,
        List<@Size(max = 160) String> boundaryRules
) {}
