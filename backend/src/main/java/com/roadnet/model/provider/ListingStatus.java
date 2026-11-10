package com.roadnet.model.provider;

/**
 * Lifecycle of a provider listing. Providers never self-approve: a newly
 * created or edited listing enters PENDING_APPROVAL and only an admin action
 * moves it to LIVE or REJECTED. PAUSED hides the listing from new bookings.
 */
public enum ListingStatus {
    DRAFT,
    PENDING_APPROVAL,
    LIVE,
    PAUSED,
    REJECTED,
    ARCHIVED
}