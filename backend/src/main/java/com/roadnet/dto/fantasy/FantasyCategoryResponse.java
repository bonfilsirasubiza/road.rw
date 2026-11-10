package com.roadnet.dto.fantasy;

/**
 * A catalogue category as shown in the UI.
 *
 * @param filters the category-specific filter keys the client should render
 *                (e.g. ["setting","duration","budget"])
 */
public record FantasyCategoryResponse(
        Long id,
        String slug,
        String name,
        String description,
        int displayOrder,
        boolean requiresApproval,
        boolean requiresAdultGate,
        java.util.List<String> filters
) {}
