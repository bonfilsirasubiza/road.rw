package com.roadnet.model.enums;

/**
 * Lifecycle of a managed appointment (spec §2 APPOINTMENTS).
 */
public enum AppointmentStatus {
    PLANNED,
    CONFIRMED,
    CANCELLED,
    COMPLETED
}