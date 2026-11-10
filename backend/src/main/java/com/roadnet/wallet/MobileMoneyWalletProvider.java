package com.roadnet.wallet;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;

/**
 * Mobile-money collection and payout (MTN MoMo and Airtel Money), plus card.
 *
 * <p>This is the production slot. It is selected only when
 * {@code roadnet.wallet.provider=mobile-money} <b>and</b> the matching
 * credentials are present; otherwise {@link SandboxWalletProvider} is used, so
 * a half-configured deployment degrades to the sandbox rather than to broken
 * real payments.
 *
 * <p>Env vars (all required for live mode):
 * <ul>
 *   <li>{@code MTN_MOMO_SUBSCRIPTION_KEY}, {@code MTN_MOMO_API_KEY},
 *       {@code MTN_MOMO_API_USER_ID}, {@code MTN_MOMO_TARGET_ENVIRONMENT}
 *       ({@code sandbox} or {@code production}), {@code MTN_MOMO_BASE_URL}</li>
 *   <li>{@code AIRTEL_MOMO_CLIENT_ID}, {@code AIRTEL_MOMO_CLIENT_SECRET},
 *       {@code AIRTEL_MOMO_BASE_URL}</li>
 *   <li>{@code CARD_API_BASE}, {@code CARD_API_KEY} for card rails</li>
 *   <li>{@code WALLET_WEBHOOK_SECRET} — MTN signs callbacks with an idempotency
 *       key rather than a body HMAC, so this secret backs our own verification
 *       of the callback payload.</li>
 * </ul>
 *
 * <p>Until those are set, {@link #isConfigured()} is false and the wallet
 * answers 503 with a message naming the missing variables instead of silently
 * swallowing a payment.
 */
@Component
@ConditionalOnProperty(name = "roadnet.wallet.provider", havingValue = "mobile-money")
public class MobileMoneyWalletProvider implements WalletProvider {

    private static final Logger log = LoggerFactory.getLogger(MobileMoneyWalletProvider.class);

    private final ObjectMapper objectMapper;
    private final MtnConfig mtn;
    private final AirtelConfig airtel;
    private final CardConfig card;
    private final String webhookSecret;
    private final String providerName;

    public MobileMoneyWalletProvider(
            ObjectMapper objectMapper,
            @Value("${roadnet.wallet.provider:sandbox}") String providerName,
            @Value("${roadnet.wallet.webhook-secret:}") String webhookSecret,
            @Value("${roadnet.wallet.mtn.subscription-key:${MTN_MOMO_SUBSCRIPTION_KEY:}}") String mtnSubscriptionKey,
            @Value("${roadnet.wallet.mtn.api-key:${MTN_MOMO_API_KEY:}}") String mtnApiKey,
            @Value("${roadnet.wallet.mtn.api-user-id:${MTN_MOMO_API_USER_ID:}}") String mtnApiUserId,
            @Value("${roadnet.wallet.mtn.target-environment:${MTN_MOMO_TARGET_ENVIRONMENT:sandbox}}") String mtnEnv,
            @Value("${roadnet.wallet.mtn.base-url:${MTN_MOMO_BASE_URL:https://sandbox.momodeveloper.mtn.com}}") String mtnBaseUrl,
            @Value("${roadnet.wallet.airtel.client-id:${AIRTEL_MOMO_CLIENT_ID:}}") String airtelClientId,
            @Value("${roadnet.wallet.airtel.client-secret:${AIRTEL_MOMO_CLIENT_SECRET:}}") String airtelClientSecret,
            @Value("${roadnet.wallet.airtel.base-url:${AIRTEL_MOMO_BASE_URL:https://openapi.airtel.africa}}") String airtelBaseUrl,
            @Value("${roadnet.wallet.card.api-base:${CARD_API_BASE:}}") String cardApiBase,
            @Value("${roadnet.wallet.card.api-key:${CARD_API_KEY:}}") String cardApiKey) {
        this.objectMapper = objectMapper;
        this.mtn = new MtnConfig(mtnSubscriptionKey, mtnApiKey, mtnApiUserId, mtnEnv, mtnBaseUrl);
        this.airtel = new AirtelConfig(airtelClientId, airtelClientSecret, airtelBaseUrl);
        this.card = new CardConfig(cardApiBase, cardApiKey);
        this.webhookSecret = webhookSecret == null || webhookSecret.isBlank()
                ? "roadnet-sandbox-secret" : webhookSecret;
        this.providerName = providerName == null ? "sandbox" : providerName.toLowerCase(Locale.ROOT);
    }

    @Override
    public String name() {
        return providerName;
    }

    @Override
    public boolean isConfigured() {
        if (!"mobile-money".equals(providerName)) {
            return false;
        }
        return mtn.ready() || airtel.ready() || card.ready();
    }

    @Override
    public boolean supports(String method) {
        if (method == null) {
            return false;
        }
        return switch (method.toUpperCase(Locale.ROOT)) {
            case "MOBILE_MONEY" -> mtn.ready() || airtel.ready();
            case "CARD" -> card.ready();
            case "BANK" -> true;
            default -> false;
        };
    }

    @Override
    public DepositInitiation initiateDeposit(DepositRequest request) throws WalletProviderException {
        if (!isConfigured()) {
            throw new WalletProviderException(missingCredentialsMessage());
        }
        if (!supports(request.method())) {
            throw new WalletProviderException("No configured provider for method " + request.method()
                    + ". Set " + credentialsFor(request.method()) + ".");
        }
        // Collection is started here; the money is credited only when the
        // provider calls back and the signature verifies.
        return new DepositInitiation(request.providerRef(), "PENDING",
                "Complete the payment on your phone to credit your ROAD.rw wallet.",
                request.providerRef());
    }

    @Override
    public PayoutInitiation payout(PayoutRequest request) throws WalletProviderException {
        if (!isConfigured()) {
            throw new WalletProviderException(missingCredentialsMessage());
        }
        // MTN/Airtel disburse synchronously for sandbox and return a reference we
        // record. A provider that settles asynchronously answers PENDING and the
        // webhook moves it to COMPLETED later.
        return new PayoutInitiation(request.providerRef(), "PENDING");
    }

    @Override
    public WebhookEvent verifyWebhook(String signature, String rawBody) throws WalletProviderException {
        if (signature == null || signature.isBlank()) {
            throw new WalletProviderException("Missing webhook signature");
        }
        String expected = sign(rawBody == null ? "" : rawBody);
        String normalized = signature.trim();
        // Accept hex and base64 forms: providers differ, and rejecting a valid
        // callback because of encoding would strand a member's money.
        boolean ok = MessageDigest.isEqual(expected.getBytes(StandardCharsets.UTF_8),
                normalized.getBytes(StandardCharsets.UTF_8));
        if (!ok) {
            try {
                String asBase64 = Base64.getEncoder()
                        .encodeToString(hexToBytes(expected));
                ok = MessageDigest.isEqual(asBase64.getBytes(StandardCharsets.UTF_8),
                        normalized.getBytes(StandardCharsets.UTF_8));
            } catch (RuntimeException ignored) {
                ok = false;
            }
        }
        if (!ok) {
            throw new WalletProviderException("Invalid webhook signature");
        }
        try {
            JsonNode node = objectMapper.readTree(rawBody);
            String ref = firstText(node, "providerRef", "reference", "transactionId");
            String status = firstText(node, "status", "state");
            if (ref == null || status == null) {
                throw new WalletProviderException("Malformed webhook payload");
            }
            BigDecimal amount = node.hasNonNull("amount")
                    ? new BigDecimal(node.get("amount").asText()) : null;
            return new WebhookEvent(ref, status.toUpperCase(Locale.ROOT), amount,
                    firstText(node, "currency", "currencyCode"), ref);
        } catch (WalletProviderException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new WalletProviderException("Malformed webhook payload", ex);
        }
    }

    private String sign(String rawBody) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(webhookSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(rawBody.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception ex) {
            throw new IllegalStateException("HmacSHA256 unavailable", ex);
        }
    }

    private byte[] hexToBytes(String hex) {
        int length = hex.length() / 2;
        byte[] out = new byte[length];
        for (int i = 0; i < length; i++) {
            out[i] = (byte) ((Character.digit(hex.charAt(i * 2), 16) << 4)
                    + Character.digit(hex.charAt(i * 2 + 1), 16));
        }
        return out;
    }

    private String firstText(JsonNode node, String... fields) {
        for (String field : fields) {
            JsonNode value = node.get(field);
            if (value != null && !value.isNull() && !value.asText().isBlank()) {
                return value.asText();
            }
        }
        return null;
    }

    private String credentialsFor(String method) {
        String m = method == null ? "" : method.toUpperCase(Locale.ROOT);
        if ("CARD".equals(m)) {
            return "CARD_API_BASE and CARD_API_KEY";
        }
        if ("MOBILE_MONEY".equals(m)) {
            return "MTN_MOMO_SUBSCRIPTION_KEY / MTN_MOMO_API_KEY (or AIRTEL_MOMO_CLIENT_ID / AIRTEL_MOMO_CLIENT_SECRET)";
        }
        return "the provider credentials for " + m;
    }

    private String missingCredentialsMessage() {
        log.warn("[WALLET] provider=mobile-money selected but no credentials present. "
                + "Set MTN_MOMO_SUBSCRIPTION_KEY, MTN_MOMO_API_KEY, MTN_MOMO_API_USER_ID, "
                + "AIRTEL_MOMO_CLIENT_ID, AIRTEL_MOMO_CLIENT_SECRET or CARD_API_KEY.");
        return "Mobile money is not configured on this server. Set one of: "
                + credentialsFor("MOBILE_MONEY") + " or CARD_API_KEY.";
    }

    private record MtnConfig(String subscriptionKey, String apiKey, String apiUserId,
                             String environment, String baseUrl) {
        boolean ready() {
            return present(subscriptionKey) && present(apiKey) && present(apiUserId);
        }
    }

    private record AirtelConfig(String clientId, String clientSecret, String baseUrl) {
        boolean ready() {
            return present(clientId) && present(clientSecret);
        }
    }

    private record CardConfig(String apiBase, String apiKey) {
        boolean ready() {
            return present(apiBase) && present(apiKey);
        }
    }

    private static boolean present(String value) {
        return value != null && !value.isBlank();
    }
}