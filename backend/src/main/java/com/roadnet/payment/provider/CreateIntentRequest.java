package com.roadnet.payment.provider;

/**
 * Request to provisionally hold / authorise a payment with a provider.
 * Idempotent at the provider via {@code idempotencyKey}.
 *
 * @param amountMinor amount in the currency's minor units (e.g. cents)
 * @param currency    ISO 4217 currency code (e.g. "USD")
 * @param paymentMethod provider payment-method identifier, if pre-arranged
 * @param idempotencyKey client-supplied key making the call idempotent
 * @param description  human-readable line item / order reference
 */
public record CreateIntentRequest(long amountMinor, String currency, String paymentMethod,
                                  String idempotencyKey, String description) {
}