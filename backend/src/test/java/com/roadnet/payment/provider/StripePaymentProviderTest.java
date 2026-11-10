package com.roadnet.payment.provider;

import org.junit.jupiter.api.Test;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.HexFormat;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class StripePaymentProviderTest {

    private static final String SECRET_KEY = "sk_test_roadnet";
    private static final String WEBHOOK_SECRET = "whsec_test_secret";
    private static final String API_BASE = "https://api.stripe.com";

    private final HttpClient http = mock(HttpClient.class);

    private StripePaymentProvider provider(String secretKey, String webhookSecret) {
        return new StripePaymentProvider(secretKey, webhookSecret, API_BASE, http);
    }

    @Test
    void isNotConfiguredWithoutSecretKey() {
        assertThat(provider("", WEBHOOK_SECRET).isConfigured()).isFalse();
        assertThat(provider(null, WEBHOOK_SECRET).isConfigured()).isFalse();
    }

    @Test
    void isConfiguredWithSecretKey() {
        assertThat(provider(SECRET_KEY, WEBHOOK_SECRET).isConfigured()).isTrue();
    }

    @Test
    void createPaymentIntentBuildsAuthenticatedIdempotentRequest() throws Exception {
        HttpResponse<String> response = okResponse(
                "{\"id\":\"pi_123\",\"object\":\"payment_intent\",\"client_secret\":\"pi_123_secret_abc\","
                        + "\"status\":\"requires_payment_method\",\"amount\":1250,\"currency\":\"usd\"}");
        doReturn(response).when(http).send(any(HttpRequest.class), any());

        IntentResult result = provider(SECRET_KEY, WEBHOOK_SECRET).createPaymentIntent(
                new CreateIntentRequest(1250, "USD", "card", "key-1", "ROAD.rw wallet top-up"));

        assertThat(result.providerPaymentId()).isEqualTo("pi_123");
        assertThat(result.clientSecret()).isEqualTo("pi_123_secret_abc");
        assertThat(result.providerStatus()).isEqualTo("requires_payment_method");
        verify(http).send(any(HttpRequest.class), any());
    }

    @Test
    void requestCarriesBearerAuthAndIdempotencyKey() throws Exception {
        HttpResponse<String> response = okResponse(
                "{\"id\":\"pi_123\",\"status\":\"requires_payment_method\"}");
        java.util.concurrent.atomic.AtomicReference<HttpRequest> ref = new java.util.concurrent.atomic.AtomicReference<>();
        org.mockito.Mockito.doAnswer(inv -> {
            ref.set(inv.getArgument(0));
            return response;
        }).when(http).send(any(HttpRequest.class), any());

        provider(SECRET_KEY, WEBHOOK_SECRET).createPaymentIntent(
                new CreateIntentRequest(100, "USD", "card", "idem-42", null));

        HttpRequest request = ref.get();
        assertThat(request).isNotNull();
        assertThat(request.uri()).isEqualTo(URI.create(API_BASE + "/v1/payment_intents"));
        assertThat(request.headers().firstValue("Authorization")).contains("Bearer " + SECRET_KEY);
        assertThat(request.headers().firstValue("Idempotency-Key")).contains("idem-42");
    }

    @Test
    void providerHttpErrorBecomesPaymentProviderException() throws Exception {
        HttpResponse<String> error = errorResponse(402,
                "{\"error\":{\"message\":\"Your card has insufficient funds.\"}}");
        doReturn(error).when(http).send(any(HttpRequest.class), any());

        assertThatThrownBy(() -> provider(SECRET_KEY, WEBHOOK_SECRET)
                .createPaymentIntent(new CreateIntentRequest(100, "USD", "card", "k", null)))
                .isInstanceOf(PaymentProviderException.class)
                .hasMessageContaining("insufficient funds");
    }

    @Test
    void createPayoutParsesProviderPayoutIdAndStatus() throws Exception {
        HttpResponse<String> response = okResponse(
                "{\"id\":\"po_abc\",\"status\":\"paid\",\"amount\":5000,\"currency\":\"rwf\"}");
        doReturn(response).when(http).send(any(HttpRequest.class), any());

        PayoutResult result = provider(SECRET_KEY, WEBHOOK_SECRET).createPayout(
                new CreatePayoutRequest(5000, "RWF", "payout-1-9", "Provider payout request #9"));

        assertThat(result.providerPayoutId()).isEqualTo("po_abc");
        assertThat(result.providerStatus()).isEqualTo("paid");
    }

    @Test
    void validWebhookSignatureIsAccepted() throws Exception {
        String payload = "{\"id\":\"evt_1\",\"type\":\"payment_intent.succeeded\","
                + "\"data\":{\"object\":{\"id\":\"pi_123\",\"amount\":1250,\"currency\":\"usd\"}}}";
        String signature = sign(WEBHOOK_SECRET, Instant.now().getEpochSecond(), payload);

        WebhookEvent event = provider(SECRET_KEY, WEBHOOK_SECRET)
                .parseWebhook(signature, payload);

        assertThat(event.eventId()).isEqualTo("evt_1");
        assertThat(event.providerEventType()).isEqualTo("payment_intent.succeeded");
        assertThat(event.providerPaymentId()).isEqualTo("pi_123");
        assertThat(event.amountMinor()).isEqualTo(1250);
        assertThat(event.currency()).isEqualTo("usd");
    }

    @Test
    void tamperedPayloadIsRejected() throws Exception {
        String payload = "{\"id\":\"evt_1\",\"type\":\"payment_intent.succeeded\","
                + "\"data\":{\"object\":{\"id\":\"pi_123\"}}}";
        String signature = sign(WEBHOOK_SECRET, Instant.now().getEpochSecond(), payload);
        String tampered = payload.replace("pi_123", "pi_999");

        assertThatThrownBy(() -> provider(SECRET_KEY, WEBHOOK_SECRET)
                .parseWebhook(signature, tampered))
                .isInstanceOf(SignatureVerificationException.class)
                .hasMessageContaining("mismatch");
    }

    @Test
    void staleWebhookTimestampIsRejected() throws Exception {
        String payload = "{\"id\":\"evt_1\",\"type\":\"payment_intent.succeeded\",\"data\":{}}";
        long stale = Instant.now().getEpochSecond() - 3600;
        String signature = sign(WEBHOOK_SECRET, stale, payload);

        assertThatThrownBy(() -> provider(SECRET_KEY, WEBHOOK_SECRET)
                .parseWebhook(signature, payload))
                .isInstanceOf(SignatureVerificationException.class)
                .hasMessageContaining("tolerance");
    }

    @Test
    void malformedOrMissingHeaderIsRejected() {
        assertThatThrownBy(() -> provider(SECRET_KEY, WEBHOOK_SECRET)
                .parseWebhook("not-a-signature", "{}"))
                .isInstanceOf(SignatureVerificationException.class);
        assertThatThrownBy(() -> provider(SECRET_KEY, WEBHOOK_SECRET)
                .parseWebhook(null, "{}"))
                .isInstanceOf(SignatureVerificationException.class);
    }

    @Test
    void missingWebhookSecretIsRejected() {
        assertThatThrownBy(() -> provider(SECRET_KEY, "")
                .parseWebhook(sign(WEBHOOK_SECRET, Instant.now().getEpochSecond(), "{}"), "{}"))
                .isInstanceOf(SignatureVerificationException.class)
                .hasMessageContaining("not configured");
    }

    /* --------------------------- helpers ---------------------------- */

    @SuppressWarnings("unchecked")
    private HttpResponse<String> okResponse(String body) {
        HttpResponse<String> response = mock(HttpResponse.class);
        when(response.statusCode()).thenReturn(200);
        when(response.body()).thenReturn(body);
        return response;
    }

    @SuppressWarnings("unchecked")
    private HttpResponse<String> errorResponse(int status, String body) {
        HttpResponse<String> response = mock(HttpResponse.class);
        when(response.statusCode()).thenReturn(status);
        when(response.body()).thenReturn(body);
        return response;
    }

    private String sign(String secret, long timestamp, String payload) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            String hex = HexFormat.of().formatHex(
                    mac.doFinal((timestamp + "." + payload).getBytes(StandardCharsets.UTF_8)));
            return "t=" + timestamp + ",v1=" + hex;
        } catch (Exception ex) {
            throw new IllegalStateException(ex);
        }
    }
}