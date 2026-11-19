package com.roadnet.dto.fantasy;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record FantasyJournalResponse(
        Long id,
        Long experienceId,
        String experienceTitle,
        String title,
        String body,
        String mood,
        LocalDate entryDate,
        boolean privateEntry,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
