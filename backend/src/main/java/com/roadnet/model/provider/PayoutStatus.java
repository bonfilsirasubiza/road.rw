package com.roadnet.model.provider;

/**
 * Lifecycle of a mock provider payout request.
 */
public enum PayoutStatus {
    PENDING,
    PAID,
    FAILED,
    CANCELLED
}