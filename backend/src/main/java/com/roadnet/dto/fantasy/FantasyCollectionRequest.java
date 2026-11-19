package com.roadnet.dto.fantasy;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record FantasyCollectionRequest(
        @NotBlank(message = "A collection name is required")
        @Size(max = 120) String name,
        @Size(max = 500) String description,
        String visibility
) {}
