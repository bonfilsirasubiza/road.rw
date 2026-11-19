package com.roadnet.dto.fantasy;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record FantasyAssistantRequest(
        @NotBlank(message = "Ask the assistant something")
        @Size(max = 1000) String message
) {}
