package com.roadnet.payment.provider;

/**
 * Result of creating a payout at a provider.
 *
 * @param providerPayoutId provider-side payout id
 * @param providerStatus   provider's raw status string
 */
public record PayoutResult(String providerPayoutId, String providerStatus) {
}