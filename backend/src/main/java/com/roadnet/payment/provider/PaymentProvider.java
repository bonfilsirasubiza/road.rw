package com.roadnet.payment.provider;

/**
 * Port for a real payment provider (PSP). ROAD.rw never "fakes" money:
 * a provider must be configured via environment secrets or payment endpoints
 * fail fast with a useful error.
 *
 * <p>Implementations talk to the provider's real (test/sandbox or live)
 * API. Providers that require credentials must return
 * {@code false} from {@link #isConfigured()} when secrets are absent.
 */
public interface PaymentProvider {

    /** Short provider name, e.g. "stripe". Stored on intents/payouts. */
    String name();

    /** Whether this provider has credentials/wiring available in this environment. */
    boolean isConfigured();

    /**
     * Create a payment intent (provisional hold / authorisation). Idempotent at
     * the provider using {@code request.idempotencyKey}.
     */
    IntentResult createPaymentIntent(CreateIntentRequest request) throws PaymentProviderException;

    /** Confirm (capture) a previously created intent. */
    IntentResult confirmPaymentIntent(String providerPaymentId) throws PaymentProviderException;

    /** Fetch the current state of an intent from the provider. */
    IntentResult retrievePaymentIntent(String providerPaymentId) throws PaymentProviderException;

    /** Cancel an intent that has not yet succeeded. */
    IntentResult cancelPaymentIntent(String providerPaymentId) throws PaymentProviderException;

    /** Create a payout to the connected payout destination. Idempotent via key. */
    PayoutResult createPayout(CreatePayoutRequest request) throws PaymentProviderException;

    /**
     * Verify the provider webhook signature and parse the event.
     *
     * @param signatureHeader header used by the provider (e.g. {@code Stripe-Signature})
     * @param rawBody         raw request body bytes as received
     * @return the parsed, signature-verified event
     * @throws SignatureVerificationException if the signature is absent/invalid
     */
    WebhookEvent parseWebhook(String signatureHeader, String rawBody) throws SignatureVerificationException;
}