package com.roadnet.dto.fantasy;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Report an inappropriate idea or invitation (feeds the existing report queue). */
public record FantasyReportRequest(
        @NotBlank(message = "A reason is required")
        @Size(max = 200)
        String reason,

        @Size(max = 1000)
        String details
) {}
