package com.roadnet.model.enums;

/**
 * Operational state of a managed profile, controlled by the manager only when
 * the owner granted the STATUS permission (spec §2 STATUS). Independent from
 * the authorization status (ACTIVE/REVOKED/…).
 */
public enum OperationalStatus {
    AVAILABLE,
    BUSY,
    AWAY,
    AVAILABLE_FOR_APPOINTMENT,
    UNAVAILABLE,
    TEMPORARILY_INACTIVE,
    PAUSED
}