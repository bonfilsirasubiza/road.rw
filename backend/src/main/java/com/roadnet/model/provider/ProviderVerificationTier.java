package com.roadnet.model.provider;

/**
 * Cumulative verification tiers for provider/agency trust.
 * Order matters: each enum constant implies all constants declared before it
 * (NONE < PHONE_VERIFIED < EMAIL_VERIFIED < IDENTITY_VERIFIED < COMMUNITY_TRUSTED).
 * DO NOT reorder these constants.
 */
public enum ProviderVerificationTier {
    NONE,
    PHONE_VERIFIED,
    EMAIL_VERIFIED,
    IDENTITY_VERIFIED,
    COMMUNITY_TRUSTED
}