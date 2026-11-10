package com.roadnet.payment.service;

import com.roadnet.currency.service.CurrencyRateService;
import com.roadnet.exception.ApiException;
import com.roadnet.model.Transaction;
import com.roadnet.model.User;
import com.roadnet.model.enums.Role;
import com.roadnet.model.enums.TransactionMethod;
import com.roadnet.model.enums.TransactionStatus;
import com.roadnet.model.enums.TransactionType;
import com.roadnet.model.provider.PayoutStatus;
import com.roadnet.payment.dto.CreatePaymentIntentRequest;
import com.roadnet.payment.dto.PaymentIntentResponse;
import com.roadnet.payment.model.PaymentEvent;
import com.roadnet.payment.model.PaymentEventType;
import com.roadnet.payment.model.PaymentIntent;
import com.roadnet.payment.model.PaymentIntentStatus;
import com.roadnet.payment.provider.CreateIntentRequest;
import com.roadnet.payment.provider.CreatePayoutRequest;
import com.roadnet.payment.provider.IntentResult;
import com.roadnet.payment.provider.PaymentProvider;
import com.roadnet.payment.provider.PaymentProviderException;
import com.roadnet.payment.provider.PayoutResult;
import com.roadnet.payment.provider.SignatureVerificationException;
import com.roadnet.payment.provider.StripePaymentProvider;
import com.roadnet.payment.provider.WebhookEvent;
import com.roadnet.payment.repository.PaymentEventRepository;
import com.roadnet.payment.repository.PaymentIntentRepository;
import com.roadnet.repository.TransactionRepository;
import com.roadnet.repository.UserRepository;
import com.roadnet.repository.provider.PayoutRepository;
import com.roadnet.rewards.model.WalletLedgerEntry;
import com.roadnet.rewards.model.WalletLedgerKind;
import com.roadnet.rewards.repository.WalletLedgerEntryRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

/**
 * Orchestrates ROAD.rw payments through the configured {@link PaymentProvider}.
 *
 * <p>Real money only. If no provider is configured, every operation fails fast
 * with HTTP 503 flow - nothing is ever silently simulated. Idempotency and
 * reconciliation are enforced in the database: intents carry a unique
 * idempotency key and every webhook is persisted exactly once before any state
 * change (replays are no-ops). The external payment lifecycle (this package)
 * stays structurally separate from Road Points (non-cash reputation) and from
 * the internal Road Wallet ledger; successful WALLET_TOPUP intents in RWF credit
 * that ledger only as a real-money consequence of an external charge.
 */
@Service
public class PaymentGatewayService {

    private static final Logger log = LoggerFactory.getLogger(PaymentGatewayService.class);

    private final PaymentProvider provider;
    private final PaymentIntentRepository intentRepository;
    private final PaymentEventRepository eventRepository;
    private final UserRepository userRepository;
    private final TransactionRepository transactionRepository;
    private final PayoutRepository providerPayoutRepository;
    private final WalletLedgerEntryRepository walletLedgerEntryRepository;
    private final CurrencyRateService currencyRateService;

    public PaymentGatewayService(StripePaymentProvider provider,
                                 PaymentIntentRepository intentRepository,
                                 PaymentEventRepository eventRepository,
                                 UserRepository userRepository,
                                 TransactionRepository transactionRepository,
                                 PayoutRepository providerPayoutRepository,
                                 WalletLedgerEntryRepository walletLedgerEntryRepository,
                                 CurrencyRateService currencyRateService) {
        this.provider = provider;
        this.intentRepository = intentRepository;
        this.eventRepository = eventRepository;
        this.userRepository = userRepository;
        this.transactionRepository = transactionRepository;
        this.providerPayoutRepository = providerPayoutRepository;
        this.walletLedgerEntryRepository = walletLedgerEntryRepository;
        this.currencyRateService = currencyRateService;
    }

    public boolean isConfigured() {
        return provider.isConfigured();
    }

    /* ------------------------------------------------------------------ */
    /*  User-facing intent lifecycle                                       */
    /* ------------------------------------------------------------------ */

    @Transactional
    public PaymentIntentResponse createIntent(User user, CreatePaymentIntentRequest request) {
        validatePurpose(request);
        requireConfigured();

        String idempotencyKey = normalizeIdempotencyKey(request.getIdempotencyKey());
        intentRepository.findByUserIdAndIdempotencyKey(user.getId(), idempotencyKey)
                .ifPresent(existing -> {
                    throw new ApiException("A payment intent for this idempotency key already exists",
                            HttpStatus.CONFLICT);
                });

        String currency = request.getCurrency().toUpperCase();
        CurrencyRateService.Quote quote = null;
        long amountMinor;
        if (request.getBaseAmountMinor() != null) {
            quote = currencyRateService.quoteForBase(request.getBaseAmountMinor(), currency);
            amountMinor = quote.amountMinor();
        } else {
            if (request.getAmount() == null) {
                throw new ApiException("Either amount or baseAmountMinor is required",
                        HttpStatus.BAD_REQUEST);
            }
            amountMinor = toMinor(request.getAmount(), currency);
        }

        IntentResult result;
        try {
            result = provider.createPaymentIntent(new CreateIntentRequest(
                    amountMinor, currency, request.getPaymentMethod(), idempotencyKey,
                    request.getDescription()));
        } catch (PaymentProviderException ex) {
            log.warn("[PAY] intent creation failed: {}", ex.getMessage());
            throw new ApiException("Payment provider could not create the intent: " + ex.getMessage(),
                    HttpStatus.BAD_GATEWAY);
        }

        PaymentIntent intent = new PaymentIntent();
        intent.setUserId(user.getId());
        intent.setAmountMinor(amountMinor);
        intent.setCurrency(currency);
        if (quote != null) {
            intent.setBaseCurrency(quote.baseCurrency());
            intent.setBaseAmountMinor(quote.baseAmountMinor());
            intent.setFxRate(quote.rate());
            intent.setFxLockedAt(LocalDateTime.now());
        }
        intent.setPaymentMethod(request.getPaymentMethod());
        intent.setPurpose(request.getPurpose().toUpperCase());
        intent.setStatus(mapStatus(result.providerStatus()));
        intent.setProviderName(provider.name());
        intent.setProviderPaymentId(result.providerPaymentId());
        intent.setClientSecret(result.clientSecret());
        intent.setIdempotencyKey(idempotencyKey);
        return PaymentIntentResponse.from(intentRepository.save(intent), fractionDigits(currency));
    }

    @Transactional
    public PaymentIntentResponse confirm(User user, Long intentId) {
        PaymentIntent intent = owned(user, intentId);
        requireConfigured();
        if (intent.getStatus() == PaymentIntentStatus.SUCCEEDED) {
            return PaymentIntentResponse.from(intent, fractionDigits(intent.getCurrency()));
        }
        try {
            updateFromProvider(intent, provider.confirmPaymentIntent(intent.getProviderPaymentId()));
        } catch (PaymentProviderException ex) {
            log.warn("[PAY] confirm failed for intent {}: {}", intentId, ex.getMessage());
            intent.setStatus(PaymentIntentStatus.FAILED);
            intentRepository.save(intent);
            throw new ApiException("Payment confirmation failed: " + ex.getMessage(), HttpStatus.BAD_GATEWAY);
        }
        return PaymentIntentResponse.from(intentRepository.save(intent), fractionDigits(intent.getCurrency()));
    }

    @Transactional
    public PaymentIntentResponse cancel(User user, Long intentId) {
        PaymentIntent intent = owned(user, intentId);
        requireConfigured();
        if (isTerminal(intent.getStatus()) && intent.getStatus() != PaymentIntentStatus.PROCESSING) {
            throw new ApiException("Payment intent already " + intent.getStatus(), HttpStatus.CONFLICT);
        }
        try {
            updateFromProvider(intent, provider.cancelPaymentIntent(intent.getProviderPaymentId()));
        } catch (PaymentProviderException ex) {
            intent.setStatus(PaymentIntentStatus.FAILED);
            intentRepository.save(intent);
            throw new ApiException("Payment cancellation failed: " + ex.getMessage(), HttpStatus.BAD_GATEWAY);
        }
        return PaymentIntentResponse.from(intentRepository.save(intent), fractionDigits(intent.getCurrency()));
    }

    @Transactional(readOnly = true)
    public PaymentIntentResponse get(User user, Long intentId) {
        return PaymentIntentResponse.from(owned(user, intentId), 2);
    }

    @Transactional(readOnly = true)
    public Page<PaymentIntent> listMyIntents(Long userId, int page, int size) {
        return intentRepository.findByUserId(userId, PageRequest.of(Math.max(0, page), Math.min(100, size)));
    }

    private PaymentIntent owned(User user, Long intentId) {
        PaymentIntent intent = intentRepository.findById(intentId)
                .orElseThrow(() -> new ApiException("Payment intent not found", HttpStatus.NOT_FOUND));
        if (!intent.getUserId().equals(user.getId()) && user.getRole() == Role.USER) {
            throw new ApiException("Not allowed to access this payment intent", HttpStatus.FORBIDDEN);
        }
        return intent;
    }

    /* ------------------------------------------------------------------ */
    /*  Payouts (used by the provider earnings track)                      */
    /* ------------------------------------------------------------------ */

    /**
     * Executes a real payout through the provider. The caller persists the
     * provider payout row with the returned provider payout id; webhook
     * {@code payout.paid}/{@code payout.failed} events then resolve it to
     * {@code PAID}/{@code FAILED}.
     */
    @Transactional
    public PayoutResult executePayout(Long providerUserId, BigDecimal amount, String currency,
                                      Long payoutRequestId) {
        requireConfigured();
        String currencyCode = currency == null || currency.isBlank() ? "USD" : currency.toUpperCase();
        long amountMinor = toMinor(amount, currencyCode);
        String idempotencyKey = "payout-" + providerUserId + "-" + payoutRequestId;
        try {
            PayoutResult result = provider.createPayout(new CreatePayoutRequest(
                    amountMinor, currencyCode, idempotencyKey,
                    "ROAD.rw provider payout request #" + payoutRequestId));
            log.info("[PAY] payout #{} executed via {} id={} status={}",
                    payoutRequestId, provider.name(), result.providerPayoutId(), result.providerStatus());
            return result;
        } catch (PaymentProviderException ex) {
            log.warn("[PAY] payout #{} failed at provider: {}", payoutRequestId, ex.getMessage());
            throw new ApiException("Payment provider could not execute the payout: " + ex.getMessage(),
                    HttpStatus.BAD_GATEWAY);
        }
    }

    /** Maps provider payout statuses to the provider-track lifecycle. */
    public static PayoutStatus mapPayoutStatus(String providerStatus) {
        if (providerStatus == null) {
            return PayoutStatus.PENDING;
        }
        return switch (providerStatus) {
            case "paid" -> PayoutStatus.PAID;
            case "failed" -> PayoutStatus.FAILED;
            case "canceled" -> PayoutStatus.CANCELLED;
            default -> PayoutStatus.PENDING;
        };
    }

    /* ------------------------------------------------------------------ */
    /*  Webhooks & reconciliation                                          */
    /* ------------------------------------------------------------------ */

    @Transactional
    public String processWebhook(String signature, String rawBody, String ip) {
        requireConfigured();
        WebhookEvent event;
        try {
            event = provider.parseWebhook(signature, rawBody);
        } catch (SignatureVerificationException ex) {
            log.warn("[PAY] webhook signature rejected from {}: {}", ip, ex.getMessage());
            throw new ApiException("Webhook signature verification failed", HttpStatus.UNAUTHORIZED);
        }

        if (eventRepository.findByProviderEventId(event.eventId()).isPresent()) {
            log.info("[PAY] duplicate webhook event {} ignored", event.eventId());
            return "ignored-duplicate";
        }

        PaymentEventType type = PaymentEventType.fromProviderType(event.providerEventType(), provider.name());
        PaymentIntent intent = event.providerPaymentId() == null ? null
                : intentRepository.findByProviderPaymentId(event.providerPaymentId()).orElse(null);

        PaymentEvent stored = new PaymentEvent();
        stored.setProviderEventId(event.eventId());
        stored.setProviderPaymentId(event.providerPaymentId());
        stored.setType(type);
        stored.setSignatureValid(true);
        stored.setPayloadJson(rawBody);
        stored.setPaymentIntentId(intent == null ? null : intent.getId());
        stored.setProcessed(false);
        eventRepository.save(stored);

        reconcile(stored, event, intent);
        return "processed";
    }

    private void reconcile(PaymentEvent stored, WebhookEvent event, PaymentIntent intent) {
        try {
            switch (stored.getType()) {
                case PAYMENT_INTENT_SUCCEEDED -> onSucceeded(intent, stored);
                case PAYMENT_INTENT_PROCESSING -> {
                    if (intent != null && !isTerminal(intent.getStatus())) {
                        intent.setStatus(PaymentIntentStatus.PROCESSING);
                        intentRepository.save(intent);
                    }
                }
                case PAYMENT_INTENT_FAILED -> {
                    if (intent != null) {
                        intent.setStatus(PaymentIntentStatus.FAILED);
                        intentRepository.save(intent);
                    }
                }
                case PAYMENT_INTENT_CANCELED -> {
                    if (intent != null) {
                        intent.setStatus(PaymentIntentStatus.CANCELED);
                        intentRepository.save(intent);
                    }
                }
                case CHARGE_REFUNDED -> {
                    if (intent != null && intent.getStatus() == PaymentIntentStatus.SUCCEEDED) {
                        intent.setStatus(PaymentIntentStatus.REFUNDED);
                        intentRepository.save(intent);
                    }
                }
                case PAYOUT_PAID, PAYOUT_FAILED -> resolvePayoutWebhook(event);
                case UNKNOWN -> log.debug("[PAY] unhandled webhook type {} ignored", event.providerEventType());
            }
            stored.setProcessed(true);
            stored.setProcessedAt(LocalDateTime.now());
            eventRepository.save(stored);
        } catch (RuntimeException ex) {
            stored.setProcessingError(truncate(ex.getMessage()));
            eventRepository.save(stored);
            log.error("[PAY] webhook {} reconciliation failed", stored.getProviderEventId(), ex);
            throw ex;
        }
    }

    private void onSucceeded(PaymentIntent intent, PaymentEvent stored) {
        if (intent == null) {
            log.warn("[PAY] succeeded event {} has no matching intent", stored.getProviderEventId());
            return;
        }
        if (isTerminal(intent.getStatus())) {
            return;
        }
        intent.setStatus(PaymentIntentStatus.SUCCEEDED);
        intent.setSucceededAt(LocalDateTime.now());
        intentRepository.save(intent);

        if (transactionRepository.findByPaymentIntentId(intent.getId()).isEmpty()) {
            recordTransaction(intent);
        }
        creditWalletForTopUp(intent);
    }

    /**
     * Writes a real-money transaction row from a successful intent so the admin
     * finance surface reflects actual charges (never simulated).
     */
    private void recordTransaction(PaymentIntent intent) {
        Transaction txn = new Transaction();
        txn.setTxnRef("TXN-" + java.time.Year.now() + "-" + String.format("%07d", intent.getId().intValue()));
        txn.setUserId(intent.getUserId());
        txn.setPaymentIntentId(intent.getId());
        txn.setType(transactionTypeFor(intent.getPurpose()));
        txn.setMethod(TransactionMethod.CARD);
        txn.setStatus(TransactionStatus.COMPLETED);
        txn.setAmount(BigDecimal.valueOf(intent.getAmountMinor(), fractionDigits(intent.getCurrency())));
        txn.setCurrency(intent.getCurrency());
        transactionRepository.save(txn);
    }

    private TransactionType transactionTypeFor(String purpose) {
        if (purpose == null) {
            return TransactionType.BOOKING_PAYMENT;
        }
        return switch (purpose) {
            case "SUBSCRIPTION" -> TransactionType.SUBSCRIPTION;
            case "WALLET_TOPUP" -> TransactionType.WALLET_TOPUP;
            case "PAYOUT" -> TransactionType.PAYOUT;
            default -> TransactionType.BOOKING_PAYMENT;
        };
    }

    /**
     * Real-money consequence of an external WALLET_TOPUP charge: credits the
     * Road Wallet ledger. Only RWF is supported (the wallet is RWF-denominated);
     * any other currency would require FX and is rejected at intent creation.
     */
    private void creditWalletForTopUp(PaymentIntent intent) {
        if (!"WALLET_TOPUP".equals(intent.getPurpose()) || !"RWF".equalsIgnoreCase(intent.getCurrency())) {
            return;
        }
        User user = userRepository.findById(intent.getUserId()).orElse(null);
        if (user == null) {
            log.warn("[PAY] wallet top-up for unknown user {}", intent.getUserId());
            return;
        }
        long credit = intent.getAmountMinor();
        long newBalance = user.getWalletBalance() + credit;
        user.setWalletBalance(newBalance);
        userRepository.save(user);
        walletLedgerEntryRepository.save(new WalletLedgerEntry(user, credit, newBalance,
                WalletLedgerKind.TOP_UP,
                "Wallet top-up via external payment intent #" + intent.getId()));
    }

    /** Resolves provider payout webhooks against the provider-track payouts table. */
    private void resolvePayoutWebhook(WebhookEvent event) {
        if (event.providerPayoutId() == null) {
            return;
        }
        providerPayoutRepository.findByProviderPayoutId(event.providerPayoutId()).ifPresent(payout -> {
            boolean paid = "PAYOUT_PAID".equals(event.providerEventType())
                    || "payout.paid".equals(event.providerEventType());
            payout.setStatus(paid ? PayoutStatus.PAID : PayoutStatus.FAILED);
            if (paid) {
                payout.setPaidOutAt(LocalDateTime.now());
            }
            providerPayoutRepository.save(payout);
            log.info("[PAY] provider payout {} marked {}", payout.getId(), payout.getStatus());
        });
    }

    /** Admin reconciliation sweep: syncs non-terminal intents from the provider. */
    @Transactional
    public int reconcileSweep() {
        requireConfigured();
        int changed = 0;
        for (PaymentIntent intent : intentRepository.findAll()) {
            if (isTerminal(intent.getStatus()) || intent.getProviderPaymentId() == null) {
                continue;
            }
            try {
                PaymentIntentStatus before = intent.getStatus();
                updateFromProvider(intent, provider.retrievePaymentIntent(intent.getProviderPaymentId()));
                if (intent.getStatus() != before) {
                    intentRepository.save(intent);
                    changed++;
                }
            } catch (PaymentProviderException ex) {
                log.warn("[PAY] reconcile could not sync intent {}: {}", intent.getId(), ex.getMessage());
            }
        }
        return changed;
    }

    @Transactional(readOnly = true)
    public List<PaymentIntentResponse> listIntentsForAdmin(String status, int page, int size) {
        Page<PaymentIntent> result = status == null || status.isBlank()
                ? intentRepository.findAll(PageRequest.of(Math.max(0, page), Math.min(100, size)))
                : intentRepository.findByStatus(parseStatus(status), PageRequest.of(Math.max(0, page), Math.min(100, size)));
        return result.getContent().stream()
                .map(i -> PaymentIntentResponse.from(i, fractionDigits(i.getCurrency())))
                .toList();
    }

    /* ------------------------------------------------------------------ */
    /*  Internals                                                          */
    /* ------------------------------------------------------------------ */

    private void validatePurpose(CreatePaymentIntentRequest request) {
        String purpose = request.getPurpose() == null ? "" : request.getPurpose().toUpperCase();
        if (!List.of("WALLET_TOPUP", "SUBSCRIPTION", "BOOKING", "EXPERIENCE").contains(purpose)) {
            throw new ApiException("Unsupported payment purpose: " + request.getPurpose(),
                    HttpStatus.BAD_REQUEST);
        }
        if ("WALLET_TOPUP".equals(purpose) && !"RWF".equalsIgnoreCase(request.getCurrency())) {
            throw new ApiException("Wallet top-ups must be in RWF (the Road Wallet is RWF-denominated); "
                    + "use purpose=SUBSCRIPTION for other currencies", HttpStatus.BAD_REQUEST);
        }
    }

    private String normalizeIdempotencyKey(String key) {
        if (key == null || key.isBlank()) {
            return "auto-" + UUID.randomUUID() + "-" + (System.currentTimeMillis() % 100_000);
        }
        return key.length() > 100 ? key.substring(0, 100) : key;
    }

    private void updateFromProvider(PaymentIntent intent, IntentResult result) {
        intent.setProviderPaymentId(result.providerPaymentId());
        if (result.clientSecret() != null) {
            intent.setClientSecret(result.clientSecret());
        }
        intent.setStatus(mapStatus(result.providerStatus()));
    }

    private PaymentIntentStatus mapStatus(String providerStatus) {
        if (providerStatus == null) {
            return PaymentIntentStatus.REQUIRES_PAYMENT_METHOD;
        }
        return switch (providerStatus) {
            case "succeeded" -> PaymentIntentStatus.SUCCEEDED;
            case "processing" -> PaymentIntentStatus.PROCESSING;
            case "canceled" -> PaymentIntentStatus.CANCELED;
            case "requires_confirmation", "requires_capture", "requires_action" ->
                    PaymentIntentStatus.REQUIRES_CONFIRMATION;
            default -> PaymentIntentStatus.REQUIRES_PAYMENT_METHOD;
        };
    }

    private boolean isTerminal(PaymentIntentStatus status) {
        return status == PaymentIntentStatus.SUCCEEDED
                || status == PaymentIntentStatus.CANCELED
                || status == PaymentIntentStatus.FAILED
                || status == PaymentIntentStatus.REFUNDED;
    }

    private PaymentIntentStatus parseStatus(String value) {
        try {
            return PaymentIntentStatus.valueOf(value.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            return null;
        }
    }

    private void requireConfigured() {
        if (!provider.isConfigured()) {
            throw new ApiException(
                    "Payments are not configured. Set STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET "
                            + "to enable the payment provider.", HttpStatus.SERVICE_UNAVAILABLE);
        }
    }

    /** Converts a major-unit amount to provider minor units. */
    public static long toMinor(BigDecimal amount, String currency) {
        int digits = fractionDigits(currency);
        return amount.movePointRight(digits).setScale(0, java.math.RoundingMode.UNNECESSARY).longValueExact();
    }

    /** ISO-4217 minor-unit digits for the currencies ROAD.rw supports. */
    public static int fractionDigits(String currency) {
        return switch (currency == null ? "" : currency.toUpperCase()) {
            case "JPY", "KRW", "RWF", "VND", "CLP" -> 0;
            default -> 2;
        };
    }

    private String truncate(String value) {
        return value == null || value.length() <= 450 ? value : value.substring(0, 450);
    }
}