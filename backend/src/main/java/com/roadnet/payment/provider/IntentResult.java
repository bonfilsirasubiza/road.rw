package com.roadnet.payment.provider;

/**
 * Result of creating / confirming / cancelling a payment intent at a provider.
 *
 * @param providerPaymentId provider-side payment intent id
 * @param clientSecret      provider PCI-DSS client secret for 3DS/confirmation (optional)
 * @param providerStatus    provider's raw status string
 */
public record IntentResult(String providerPaymentId, String clientSecret, String providerStatus) {
}