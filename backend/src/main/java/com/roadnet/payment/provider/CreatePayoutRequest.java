package com.roadnet.payment.provider;

/**
 * Request to pay out funds to a connected payout destination.
 * Idempotent at the provider via {@code idempotencyKey}.
 *
 * @param amountMinor    amount in the currency's minor units
 * @param currency       ISO 4217 currency code
 * @param idempotencyKey client-supplied key making the call idempotent
 * @param description    human-readable payout reference
 */
public record CreatePayoutRequest(long amountMinor, String currency, String idempotencyKey,
                                  String description) {
}