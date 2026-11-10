package com.roadnet.payment.model;

/**
 * Lifecycle of a ROAD.rw payment intent.
 *
 * <p>Mirrors the states reported by real payment providers such as Stripe
 * (requires_payment_method / requires_confirmation / processing / succeeded /
 * canceled). {@code REFUNDED} is a local terminal state applied after a
 * {@code charge.refunded} webhook so reconciliation stays accurate.
 */
public enum PaymentIntentStatus {
    REQUIRES_PAYMENT_METHOD,
    REQUIRES_CONFIRMATION,
    PROCESSING,
    SUCCEEDED,
    CANCELED,
    FAILED,
    REFUNDED
}