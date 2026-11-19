package com.roadnet.dto.fantasy;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public record FantasyPlanRequest(
        @NotBlank(message = "A plan title is required")
        @Size(max = 160) String title,
        @Size(max = 2000) String notes,
        @Size(max = 200) String location,
        @NotNull(message = "Choose a date and time")
        LocalDateTime scheduledAt,
        Long experienceId,
        Long partnerUserId,
        Boolean safetyCheckConfirmed
) {}
