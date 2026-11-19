package com.roadnet.dto.fantasy;

import java.time.LocalDateTime;
import java.util.List;

public record FantasyCollectionResponse(
        Long id,
        String name,
        String description,
        String visibility,
        int itemCount,
        List<FantasyExperienceResponse> items,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
