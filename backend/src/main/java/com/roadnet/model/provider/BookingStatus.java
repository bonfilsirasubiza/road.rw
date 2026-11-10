package com.roadnet.model.provider;

/**
 * Lifecycle of a booking. A client Requested booking is fulfilled (or declined
 * by the provider). Confirming a booking locks its availability slot so it
 * cannot be double-booked.
 */
public enum BookingStatus {
    REQUESTED,
    PENDING_ADMIN_REVIEW,
    CONFIRMED,
    DECLINED,
    COMPLETED,
    CANCELLED,
    REJECTED
}