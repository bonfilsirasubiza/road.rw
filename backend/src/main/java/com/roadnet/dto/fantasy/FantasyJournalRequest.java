package com.roadnet.dto.fantasy;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record FantasyJournalRequest(
        @NotBlank(message = "A title is required")
        @Size(max = 160) String title,
        @NotBlank(message = "Write something in your entry")
        @Size(max = 10000) String body,
        @Size(max = 40) String mood,
        LocalDate entryDate,
        Long experienceId,
        Boolean privateEntry
) {}
