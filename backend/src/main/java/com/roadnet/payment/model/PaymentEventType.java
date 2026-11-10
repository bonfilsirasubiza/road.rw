package com.roadnet.payment.model;

/**
 * ROI events from the payment provider that ROAD.rw reconciles against.
 */
public enum PaymentEventType {
    PAYMENT_INTENT_SUCCEEDED,
    PAYMENT_INTENT_PROCESSING,
    PAYMENT_INTENT_FAILED,
    PAYMENT_INTENT_CANCELED,
    CHARGE_REFUNDED,
    PAYOUT_PAID,
    PAYOUT_FAILED,
    UNKNOWN;

    /**
     * Maps a provider event type string (e.g. Stripe's "payment_intent.succeeded")
     * to a ROAD.rw event type. Unknown/unhandled events map to {@link #UNKNOWN}
     * and are recorded but safely ignored.
     */
    public static PaymentEventType fromProviderType(String providerType, String providerName) {
        if (providerType == null) {
            return UNKNOWN;
        }
        return switch (providerType) {
            case "payment_intent.succeeded", "payment_intent.amount_capturable_updated",
                 "charge.succeeded" -> PAYMENT_INTENT_SUCCEEDED;
            case "payment_intent.processing" -> PAYMENT_INTENT_PROCESSING;
            case "payment_intent.payment_failed" -> PAYMENT_INTENT_FAILED;
            case "payment_intent.canceled", "charge.canceled" -> PAYMENT_INTENT_CANCELED;
            case "charge.refunded" -> CHARGE_REFUNDED;
            case "payout.paid", "transfer.created" -> PAYOUT_PAID;
            case "payout.failed", "transfer.failed" -> PAYOUT_FAILED;
            default -> UNKNOWN;
        };
    }
}