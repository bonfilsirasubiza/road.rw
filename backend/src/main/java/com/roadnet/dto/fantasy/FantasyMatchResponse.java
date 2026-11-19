package com.roadnet.dto.fantasy;

import java.time.LocalDateTime;
import java.util.List;

public record FantasyMatchResponse(
        Long id,
        Long matchedUserId,
        String displayName,
        String username,
        String city,
        String profileImage,
        int score,
        List<String> reasons,
        String status,
        LocalDateTime createdAt
) {}
