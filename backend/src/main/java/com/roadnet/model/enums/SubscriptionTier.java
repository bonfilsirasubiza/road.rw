package com.roadnet.model.enums;

/**
 * Effective subscription tier (ROAD-NET-STRATEGY-DOC §11).
 * FREE / PLUS / GOLD / PLATINUM are the four canonical tiers of the Access Formula (§15).
 * PREMIUM is a legacy value kept for database compatibility and normalised to PLATINUM.
 */
public enum SubscriptionTier {
    FREE,
    PLUS,
    GOLD,
    PLATINUM,
    PREMIUM
}