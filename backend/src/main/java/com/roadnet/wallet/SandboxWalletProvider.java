package com.roadnet.wallet;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;

/**
 * Local stand-in for a real payment provider, used for development and demos.
 *
 * <p>It follows exactly the same contract as a live provider — including
 * HMAC-SHA256 signed webhooks and a separate "collection started" step from
 * "money credited" — so the ledger code exercised in development is the same
 * code that runs in production. The only difference is that nothing leaves the
 * machine.
 *
 * <p><b>Enabled only when {@code roadnet.wallet.provider=sandbox}</b> (the
 * default for local work). With a real provider configured, this bean is not
 * selected at all.
 *
 * <p>Env vars:
 * <ul>
 *   <li>{@code WALLET_PROVIDER} — {@code sandbox} (default) or {@code mobile-money}</li>
 *   <li>{@code WALLET_WEBHOOK_SECRET} — shared secret both sides sign with</li>
 * </ul>
 */
@Component
@ConditionalOnProperty(name = "roadnet.wallet.provider", havingValue = "sandbox")
public class SandboxWalletProvider implements WalletProvider {

    private final ObjectMapper objectMapper;
    private final String secret;

    public SandboxWalletProvider(ObjectMapper objectMapper,
                                 @Value("${roadnet.wallet.webhook-secret:}") String secret) {
        this.objectMapper = objectMapper;
        this.secret = secret == null || secret.isBlank() ? "roadnet-sandbox-secret" : secret;
    }

    @Override
    public String name() {
        return "sandbox";
    }

    @Override
    public boolean isConfigured() {
        return true;
    }

    @Override
    public boolean supports(String method) {
        // The sandbox stands in for every rail so a developer can exercise the
        // whole flow without credentials.
        return true;
    }

    @Override
    public DepositInitiation initiateDeposit(DepositRequest request) {
        String instructions = request.phone() == null || request.phone().isBlank()
                ? "Approve the payment in your banking app to complete the deposit."
                : "Approve the payment request sent to " + request.phone() + ".";
        return new DepositInitiation(
                request.providerRef(),
                "PENDING",
                instructions,
                "sandbox-" + request.providerRef());
    }

    @Override
    public PayoutInitiation payout(PayoutRequest request) {
        // The sandbox pays out immediately. A live provider would answer PENDING
        // and settle later; the wallet treats both the same way.
        return new PayoutInitiation(request.providerRef(), "COMPLETED");
    }

    @Override
    public WebhookEvent verifyWebhook(String signature, String rawBody) throws WalletProviderException {
        if (signature == null || signature.isBlank()) {
            throw new WalletProviderException("Missing webhook signature");
        }
        String expected = sign(rawBody == null ? "" : rawBody);
        if (!MessageDigest.isEqual(expected.getBytes(StandardCharsets.UTF_8),
                signature.trim().getBytes(StandardCharsets.UTF_8))) {
            throw new WalletProviderException("Invalid webhook signature");
        }
        try {
            JsonNode node = objectMapper.readTree(rawBody);
            String ref = text(node, "providerRef");
            String status = text(node, "status");
            if (ref == null || status == null) {
                throw new WalletProviderException("Malformed webhook payload");
            }
            BigDecimal amount = node.hasNonNull("amount")
                    ? new BigDecimal(node.get("amount").asText()) : null;
            return new WebhookEvent(ref, status.toUpperCase(), amount, text(node, "currency"), ref);
        } catch (WalletProviderException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new WalletProviderException("Malformed webhook payload", ex);
        }
    }

    /** Signs a body the way a provider would. Used by the sandbox test endpoint. */
    public String sign(String rawBody) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(rawBody.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception ex) {
            throw new IllegalStateException("HmacSHA256 unavailable", ex);
        }
    }

    private String text(JsonNode node, String field) {
        JsonNode value = node.get(field);
        return value == null || value.isNull() ? null : value.asText();
    }
}