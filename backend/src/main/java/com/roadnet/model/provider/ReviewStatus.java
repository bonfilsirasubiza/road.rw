package com.roadnet.model.provider;

/**
 * Lifecycle of a review received by a provider. A provider may respond and may
 * flag a review for moderation.
 */
public enum ReviewStatus {
    ACTIVE,
    RESPONDED,
    FLAGGED,
    REMOVED
}