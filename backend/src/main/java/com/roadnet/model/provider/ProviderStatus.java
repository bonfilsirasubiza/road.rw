package com.roadnet.model.provider;

/**
 * Partner lifecycle. PENDING_ADMIN_REVIEW is the state every public partner
 * application (provider / organisation) lands in after /api/auth/partner-apply:
 * provider features stay restricted until an admin approves it to ACTIVE.
 */
public enum ProviderStatus {
    PENDING_ADMIN_REVIEW,
    ACTIVE,
    SUSPENDED,
    REJECTED
}