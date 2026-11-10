package com.roadnet.payment.provider;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.HexFormat;
import java.util.Map;
import java.util.StringJoiner;
import java.util.TreeMap;

/**
 * Real Stripe integration implemented over Stripe's public HTTPS API using the
 * JDK HTTP client. Credentials come exclusively from environment variables:
 * <ul>
 *   <li>{@code STRIPE_SECRET_KEY} - secret key (test key = Stripe test/sandbox mode)</li>
 *   <li>{@code STRIPE_WEBHOOK_SECRET} - webhook signing secret (whsec_…)</li>
 * </ul>
 * <p>Webhook payloads are verified with the provider's documented
 * {@code Stripe-Signature: t=…,v1=…} HMAC-SHA256 scheme before any state change.
 * When the secret key is missing, {@link #isConfigured()} returns {@code false}
 * and callers fail fast - this provider never simulates charges.
 */
@Component
public class StripePaymentProvider implements PaymentProvider {

    private static final Logger log = LoggerFactory.getLogger(StripePaymentProvider.class);

    private final String secretKey;
    private final String webhookSecret;
    private final String apiBase;
    private final HttpClient http;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public StripePaymentProvider(@Value("${roadnet.payments.stripe.secret-key:}") String secretKey,
                                 @Value("${roadnet.payments.stripe.webhook-secret:}") String webhookSecret,
                                 @Value("${roadnet.payments.stripe.api-base:https://api.stripe.com}") String apiBase,
                                 HttpClient httpClient) {
        this.secretKey = secretKey == null ? "" : secretKey.trim();
        this.webhookSecret = webhookSecret == null ? "" : webhookSecret.trim();
        this.apiBase = apiBase == null ? "https://api.stripe.com" : apiBase.trim();
        this.http = httpClient;
    }

    @Override
    public String name() {
        return "stripe";
    }

    @Override
    public boolean isConfigured() {
        return !secretKey.isBlank();
    }

    @Override
    public IntentResult createPaymentIntent(CreateIntentRequest request) throws PaymentProviderException {
        Map<String, String> form = new TreeMap<>();
        form.put("amount", String.valueOf(request.amountMinor()));
        form.put("currency", request.currency().toLowerCase());
        form.put("payment_method_types[0]", "card");
        if (request.description() != null && !request.description().isBlank()) {
            form.put("description", request.description());
        }
        form.put("metadata[roadnet_idempotency_key]", request.idempotencyKey());
        JsonNode node = post("/v1/payment_intents", form, request.idempotencyKey());
        return toIntentResult(node);
    }

    @Override
    public IntentResult confirmPaymentIntent(String providerPaymentId) throws PaymentProviderException {
        JsonNode node = post("/v1/payment_intents/" + providerPaymentId + "/confirm",
                Map.of(), null);
        return toIntentResult(node);
    }

    @Override
    public IntentResult retrievePaymentIntent(String providerPaymentId) throws PaymentProviderException {
        JsonNode node = get("/v1/payment_intents/" + providerPaymentId);
        return toIntentResult(node);
    }

    @Override
    public IntentResult cancelPaymentIntent(String providerPaymentId) throws PaymentProviderException {
        JsonNode node = post("/v1/payment_intents/" + providerPaymentId + "/cancel",
                Map.of(), null);
        return toIntentResult(node);
    }

    @Override
    public PayoutResult createPayout(CreatePayoutRequest request) throws PaymentProviderException {
        Map<String, String> form = new TreeMap<>();
        form.put("amount", String.valueOf(request.amountMinor()));
        form.put("currency", request.currency().toLowerCase());
        if (request.description() != null && !request.description().isBlank()) {
            form.put("description", request.description());
        }
        JsonNode node = post("/v1/payouts", form, request.idempotencyKey());
        return new PayoutResult(text(node, "id"), text(node, "status"));
    }

    @Override
    public WebhookEvent parseWebhook(String signatureHeader, String rawBody)
            throws SignatureVerificationException {
        if (signatureHeader == null || signatureHeader.isBlank()) {
            throw new SignatureVerificationException("Missing Stripe-Signature header");
        }
        if (webhookSecret.isBlank()) {
            throw new SignatureVerificationException("STRIPE_WEBHOOK_SECRET is not configured");
        }
        String[] parts = signatureHeader.split(",");
        long timestamp = 0;
        String signature = null;
        for (String part : parts) {
            String[] kv = part.trim().split("=", 2);
            if (kv.length == 2 && "t".equals(kv[0])) {
                timestamp = parseTimestamp(kv[1]);
            } else if (kv.length == 2 && "v1".equals(kv[0])) {
                signature = kv[1];
            }
        }
        if (timestamp == 0 || signature == null) {
            throw new SignatureVerificationException("Stripe-Signature header malformed");
        }
        if (Math.abs(System.currentTimeMillis() / 1000L - timestamp) > 300) {
            throw new SignatureVerificationException("Webhook timestamp outside tolerance window");
        }
        String signedPayload = timestamp + "." + rawBody;
        String expected = hmacSha256Hex(webhookSecret, signedPayload);
        if (!constantTimeEquals(expected, signature)) {
            throw new SignatureVerificationException("Webhook signature mismatch");
        }
        return parseVerifiedPayload(rawBody);
    }

    /* ----------------------------- HTTP ----------------------------- */

    private JsonNode post(String path, Map<String, String> form, String idempotencyKey)
            throws PaymentProviderException {
        HttpRequest.Builder builder = HttpRequest.newBuilder()
                .uri(URI.create(apiBase + path))
                .timeout(Duration.ofSeconds(30))
                .header("Authorization", "Bearer " + secretKey)
                .header("Content-Type", "application/x-www-form-urlencoded")
                .POST(HttpRequest.BodyPublishers.ofString(encodeForm(form)));
        if (idempotencyKey != null && !idempotencyKey.isBlank()) {
            builder.header("Idempotency-Key", idempotencyKey);
        }
        return send(builder.build());
    }

    private JsonNode get(String path) throws PaymentProviderException {
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(apiBase + path))
                .timeout(Duration.ofSeconds(30))
                .header("Authorization", "Bearer " + secretKey)
                .GET()
                .build();
        return send(request);
    }

    private JsonNode send(HttpRequest request) throws PaymentProviderException {
        try {
            HttpResponse<String> response = http.send(request,
                    HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            String body = response.body() == null ? "" : response.body();
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new PaymentProviderException("Stripe API request failed", response.statusCode(), truncate(body));
            }
            JsonNode node = objectMapper.readTree(body);
            if (node.has("error")) {
                throw new PaymentProviderException("Stripe API error: " + node.path("error").path("message").asText());
            }
            return node;
        } catch (IOException ex) {
            throw new PaymentProviderException("Cannot reach Stripe API: " + ex.getMessage(), ex);
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new PaymentProviderException("Stripe API request interrupted", ex);
        }
    }

    /* --------------------------- helpers ---------------------------- */

    private IntentResult toIntentResult(JsonNode node) throws PaymentProviderException {
        String id = text(node, "id");
        if (id == null) {
            throw new PaymentProviderException("Stripe response missing payment intent id");
        }
        return new IntentResult(id, node.hasNonNull("client_secret") ? node.get("client_secret").asText() : null,
                node.hasNonNull("status") ? node.get("status").asText() : null);
    }

    private WebhookEvent parseVerifiedPayload(String rawBody) throws SignatureVerificationException {
        try {
            JsonNode root = objectMapper.readTree(rawBody);
            String eventId = root.path("id").asText();
            String type = root.path("type").asText();
            JsonNode object = root.path("data").path("object");
            String paymentId = object.hasNonNull("payment_intent")
                    ? object.get("payment_intent").asText()
                    : object.path("id").asText();
            String payoutId = "payout".equals(object.path("type").asText())
                    ? object.path("id").asText()
                    : null;
            long amountMinor = object.path("amount").asLong(0);
            String currency = object.path("currency").asText();
            return new WebhookEvent(eventId, type, paymentId, payoutId, amountMinor, currency);
        } catch (IOException ex) {
            throw new SignatureVerificationException("Invalid webhook payload JSON");
        }
    }

    private String encodeForm(Map<String, String> form) {
        StringJoiner joiner = new StringJoiner("&");
        form.forEach((key, value) ->
                joiner.add(URLEncoder.encode(key, StandardCharsets.UTF_8) + "="
                        + URLEncoder.encode(value, StandardCharsets.UTF_8)));
        return joiner.toString();
    }

    private String hmacSha256Hex(String secret, String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception ex) {
            throw new IllegalStateException("HMAC-SHA256 unavailable", ex);
        }
    }

    private boolean constantTimeEquals(String a, String b) {
        if (a == null || b == null || a.length() != b.length()) {
            return false;
        }
        int result = 0;
        for (int i = 0; i < a.length(); i++) {
            result |= a.charAt(i) ^ b.charAt(i);
        }
        return result == 0;
    }

    private long parseTimestamp(String value) {
        try {
            return Long.parseLong(value.trim());
        } catch (NumberFormatException ex) {
            return 0;
        }
    }

    private String text(JsonNode node, String field) {
        return node.hasNonNull(field) ? node.get(field).asText() : null;
    }

    private String truncate(String body) {
        return body == null ? "" : (body.length() > 300 ? body.substring(0, 300) : body);
    }
}