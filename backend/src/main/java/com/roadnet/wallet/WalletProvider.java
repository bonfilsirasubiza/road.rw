package com.roadnet.wallet;

import java.math.BigDecimal;

/**
 * The money rail the wallet talks to.
 *
 * <p>ROAD.rw never invents money. A deposit is only ever credited by
 * {@link #verifyWebhook} after the provider's signature checks out, and a
 * withdrawal is only ever marked completed when the provider says the payout
 * landed. Everything the wallet knows about the outside world comes through
 * this port, so swapping sandbox for MTN MoMo / Airtel / a card PSP is a
 * configuration change and not a rewrite of the ledger rules.
 *
 * <p>Implementations must be idempotent on their own side too: they receive the
 * member's {@code idempotencyKey} so a double-clicked request does not become
 * two charges at the provider.
 */
public interface WalletProvider {

    /** Short name recorded on each transaction, e.g. {@code sandbox}, {@code mtn-momo}. */
    String name();

    /**
     * Whether this provider has credentials in this environment. When false the
     * wallet refuses money operations with a clear error instead of pretending.
     */
    boolean isConfigured();

    /** True when this provider handles the given method. */
    boolean supports(String method);

    /**
     * Asks the provider to collect {@code amount} from {@code phone} (or a card
     * token). This does NOT move money — it starts a collection whose success is
     * reported later on the webhook.
     *
     * @return the provider reference the webhook will quote back
     */
    DepositInitiation initiateDeposit(DepositRequest request) throws WalletProviderException;

    /**
     * Sends money out to {@code phone}.
     *
     * @return the payout reference, recorded so the webhook/polling can settle it
     */
    PayoutInitiation payout(PayoutRequest request) throws WalletProviderException;

    /**
     * Verifies the provider's signature and parses the event.
     *
     * @param signature value of the provider's signature header
     * @param rawBody   the request body exactly as received (never re-serialised)
     * @throws WalletProviderException when the signature is absent or invalid —
     *                                  the caller must answer 400, not credit
     */
    WebhookEvent verifyWebhook(String signature, String rawBody) throws WalletProviderException;

    // ------------------------------------------------------------------ types

    record DepositRequest(String providerRef,
                          Long userId,
                          BigDecimal amount,
                          String currency,
                          String method,
                          String phone,
                          String idempotencyKey) {
    }

    record DepositInitiation(String providerRef,
                             String status,
                             String instructions,
                             String checkoutToken) {
    }

    record PayoutRequest(String providerRef,
                         Long userId,
                         BigDecimal amount,
                         String currency,
                         String method,
                         String phone,
                         String idempotencyKey) {
    }

    record PayoutInitiation(String providerRef, String status) {
    }

    /** The verified, parsed callback. {@code status} is one of completed/failed. */
    record WebhookEvent(String providerRef,
                        String status,
                        BigDecimal amount,
                        String currency,
                        String rawReference) {
    }
}