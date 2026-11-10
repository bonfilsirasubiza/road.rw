package com.roadnet.payment.provider;

/**
 * Signature-verified provider webhook event. Only signed events reach this
 * record - invalid signatures throw before parsing completes.
 *
 * @param eventId           provider event id
 * @param providerEventType provider event type string
 * @param providerPaymentId provider payment intent id involved, if any
 * @param providerPayoutId  provider payout id involved, if any
 * @param amountMinor       amount in the currency's minor units involved, if any
 * @param currency          ISO 4217 currency code involved, if any
 */
public record WebhookEvent(String eventId, String providerEventType, String providerPaymentId,
                           String providerPayoutId, long amountMinor, String currency) {
}