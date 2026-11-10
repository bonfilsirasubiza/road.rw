package com.roadnet.model.organization;

/**
 * Organisation lifecycle. PENDING_ADMIN_REVIEW is the state every public
 * organisation application lands in after /api/auth/partner-apply: it stays in
 * the admin review queue until approved to ACTIVE.
 */
public enum OrganizationStatus {
    PENDING_ADMIN_REVIEW,
    ACTIVE,
    SUSPENDED,
    REJECTED
}