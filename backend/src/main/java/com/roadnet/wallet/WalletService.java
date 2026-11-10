package com.roadnet.wallet;

import com.roadnet.exception.ApiException;
import com.roadnet.model.Transaction;
import com.roadnet.model.User;
import com.roadnet.model.enums.TransactionMethod;
import com.roadnet.model.enums.TransactionStatus;
import com.roadnet.model.enums.TransactionType;
import com.roadnet.repository.TransactionRepository;
import com.roadnet.repository.UserRepository;
import com.roadnet.service.VerificationGate;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

/**
 * The wallet ledger: deposits in, withdrawals out, balance never negative.
 *
 * <h2>Balance</h2>
 * {@code SUM(completed deposits) - SUM(completed + pending withdrawals)}.
 * {@code users.wallet_balance} caches that number, but the cache is only ever
 * written <em>inside</em> the same transaction as the ledger row it belongs to,
 * so the two cannot drift. A pending withdrawal is subtracted the moment it is
 * inserted: that is what "reserving funds" means, and it is why a member cannot
 * spend the same money twice while a payout is in flight.
 *
 * <h2>Ordering</h2>
 * {@link #withdraw} runs in two explicit transactions rather than one annotated
 * method. Reserve-and-commit first, <em>then</em> call the provider. If we called
 * the provider first and it failed, rolling back would leave the member with no
 * money and no record; if the provider call fails after the reserve has
 * committed, the second transaction releases the reserve and records FAILED.
 *
 * <h2>Concurrency</h2>
 * Every mutation takes {@code SELECT ... FOR UPDATE} on the member's row, which
 * serialises concurrent withdrawals so two requests racing on the last 1000
 * cannot both pass the balance check. The unique index on
 * {@code idempotency_key} is the second line of defence for a double-tap.
 *
 * <h2>Deposits</h2>
 * {@link #deposit} only <em>starts</em> a collection. Money is credited by
 * {@link #handleWebhook} and nowhere else, after the signature verifies — and
 * only once, because an already-completed transaction short-circuits.
 */
@Service("walletCoreService")
public class WalletService {

    private static final Logger log = LoggerFactory.getLogger(WalletService.class);

    private final TransactionRepository transactionRepository;
    private final UserRepository userRepository;
    private final WalletProvider provider;
    private final VerificationGate verificationGate;
    private final double minWithdraw;
    private final TransactionTemplate tx;

    @PersistenceContext
    private EntityManager entityManager;

    public WalletService(TransactionRepository transactionRepository,
                         UserRepository userRepository,
                         WalletProvider provider,
                         VerificationGate verificationGate,
                         PlatformTransactionManager transactionManager,
                         @Value("${roadnet.wallet.min-withdraw:1000}") double minWithdraw) {
        this.transactionRepository = transactionRepository;
        this.userRepository = userRepository;
        this.provider = provider;
        this.verificationGate = verificationGate;
        this.minWithdraw = minWithdraw;
        this.tx = new TransactionTemplate(transactionManager);
    }

    public double minWithdraw() {
        return minWithdraw;
    }

    // ---------------------------------------------------------------- balance

    @Transactional(readOnly = true)
    public Map<String, Object> balance(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
        BigDecimal available = BigDecimal.valueOf(user.getWalletBalance());
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("balance", available);
        result.put("currency", "RWF");
        result.put("minWithdraw", BigDecimal.valueOf(minWithdraw).setScale(2, RoundingMode.HALF_UP));
        result.put("provider", provider.name());
        result.put("methods", supportedMethods());
        result.put("emailVerified", verificationGate.isVerified(user));
        return result;
    }

    private List<String> supportedMethods() {
        List<String> methods = new ArrayList<>();
        for (TransactionMethod method : TransactionMethod.values()) {
            if (provider.supports(method.name())) {
                methods.add(method.name());
            }
        }
        return methods;
    }

    // ---------------------------------------------------------------- deposit

    /**
     * Starts a collection. The balance is NOT credited here — only the webhook
     * does that.
     */
    @Transactional
    public Map<String, Object> deposit(User user, BigDecimal amount, String method, String phone,
                                       String idempotencyKey) {
        verificationGate.requireEmailVerified(user, "add money to your wallet");
        BigDecimal value = requirePositiveAmount(amount);
        TransactionMethod rail = parseMethod(method);
        if (!provider.supports(rail.name())) {
            throw new ApiException("This payment method is not available right now.",
                    HttpStatus.BAD_REQUEST);
        }
        String key = blankToNull(idempotencyKey);
        String normalizedPhone = blankToNull(phone);

        // Replaying the same request returns the original collection instead of
        // starting a second one. Ownership matters: an idempotency key is a
        // client-generated token, so a key that belongs to somebody else is not
        // our replay, it is a collision, and answering with their transaction
        // would leak their phone number and amount.
        if (key != null) {
            Transaction replay = tx.execute(status -> replayIfOwned(user.getId(), key));
            if (replay != null) {
                return describe(replay);
            }
            if (Boolean.TRUE.equals(tx.execute(
                    status -> transactionRepository.findByIdempotencyKey(key).isPresent()))) {
                throw idempotencyKeyTaken();
            }
        }

        String providerRef = "dp_" + compactUuid();
        Transaction txn = new Transaction();
        txn.setTxnRef(txnRef("DP-"));
        txn.setUserId(user.getId());
        txn.setType(TransactionType.WALLET_TOPUP);
        txn.setMethod(rail);
        txn.setStatus(TransactionStatus.PENDING);
        txn.setAmount(value);
        txn.setCurrency("RWF");
        txn.setProviderRef(providerRef);
        txn.setIdempotencyKey(key);
        txn.setPhone(normalizedPhone);
        txn.setNote("Wallet deposit");
        try {
            transactionRepository.saveAndFlush(txn);
        } catch (DataIntegrityViolationException ex) {
            // A concurrent request with the same key won the race; return its result
            // rather than failing the member for clicking twice — but only if it is
            // our own request.
            return tx.execute(status -> {
                Transaction mine = replayIfOwned(user.getId(), key);
                if (mine != null) {
                    return describe(mine);
                }
                throw idempotencyKeyTaken();
            });
        }

        WalletProvider.DepositInitiation initiation;
        try {
            initiation = provider.initiateDeposit(new WalletProvider.DepositRequest(
                    providerRef, user.getId(), value, "RWF", rail.name(), normalizedPhone, key));
        } catch (WalletProviderException ex) {
            txn.setStatus(TransactionStatus.FAILED);
            txn.setNote("Deposit could not be started: " + ex.getMessage());
            transactionRepository.save(txn);
            throw new ApiException(ex.getMessage(), HttpStatus.SERVICE_UNAVAILABLE);
        }

        Map<String, Object> result = describe(txn);
        result.put("instructions", initiation.instructions());
        result.put("checkoutToken", initiation.checkoutToken());
        return result;
    }

    // -------------------------------------------------------------- withdraw

    /**
     * Reserves the funds, commits, then pays out. Two transactions on purpose —
     * see the class comment.
     */
    public Map<String, Object> withdraw(User user, BigDecimal amount, String method, String phone,
                                        String idempotencyKey) {
        verificationGate.requireEmailVerified(user, "withdraw from your wallet");
        BigDecimal value = requirePositiveAmount(amount);
        String key = blankToNull(idempotencyKey);

        if (value.compareTo(BigDecimal.valueOf(minWithdraw)) < 0) {
            throw new ApiException("The minimum withdrawal is " + (long) minWithdraw + " RWF.",
                    HttpStatus.BAD_REQUEST);
        }
        TransactionMethod rail = parseMethod(method);
        if (!provider.supports(rail.name())) {
            throw new ApiException("This payout method is not available right now.",
                    HttpStatus.BAD_REQUEST);
        }
        String normalizedPhone = requirePhone(rail, phone);

        // ---- phase 1: reserve (own transaction, row lock held) ----
        Reserved reserved = tx.execute(status -> reserveWithdrawal(
                user.getId(), value, rail, normalizedPhone, key));
        if (reserved.replayed()) {
            return describe(reserved.txn());
        }

        // ---- phase 2: pay out (own transaction) ----
        //
        // A provider failure is handled *outside* the payout transaction on
        // purpose. Releasing the reserve and throwing inside one transaction
        // would roll the release straight back up, leaving the member with
        // neither the money nor a record. So: the payout transaction rolls back,
        // then the reserve is given back in its own committed transaction, and
        // only then is the error reported.
        try {
            return tx.execute(status -> settlePayout(reserved.txn(), rail, normalizedPhone, key));
        } catch (WalletProviderException ex) {
            releaseAfterFailedPayout(reserved.txn().getId(), ex.getMessage());
            throw new ApiException(ex.getMessage(), HttpStatus.SERVICE_UNAVAILABLE);
        }
    }

    /** Releases a reserved payout in its own transaction, so it survives the failure. */
    private void releaseAfterFailedPayout(Long transactionId, String providerMessage) {
        tx.executeWithoutResult(status -> {
            // Re-read inside this transaction: the row may have been completed by a
            // webhook in the meantime, and a completed payout must not be refunded.
            Transaction txn = transactionRepository.findById(transactionId).orElse(null);
            if (txn == null) {
                log.error("[WALLET] payout {} vanished before the reserve could be released", transactionId);
                return;
            }
            releaseReserve(txn, "Payout failed: " + providerMessage);
        });
    }

    private record Reserved(Transaction txn, boolean replayed) {
    }

    private Reserved reserveWithdrawal(Long userId, BigDecimal value, TransactionMethod rail,
                                       String phone, String key) {
        if (key != null) {
            // Same ownership rule as deposits: only *our* key is a replay.
            Transaction mine = replayIfOwned(userId, key);
            if (mine != null) {
                return new Reserved(mine, true);
            }
            if (transactionRepository.findByIdempotencyKey(key).isPresent()) {
                throw idempotencyKeyTaken();
            }
        }

        // SELECT ... FOR UPDATE: a concurrent withdrawal for this member waits here
        // and then re-reads the already-reduced balance.
        User locked = lockUser(userId);
        if (locked.getWalletBalance() < units(value)) {
            throw new ApiException("Your balance is too low for this withdrawal. Available: "
                            + locked.getWalletBalance() + " RWF.",
                    HttpStatus.BAD_REQUEST);
        }

        Transaction txn = new Transaction();
        txn.setTxnRef(txnRef("WD-"));
        txn.setUserId(userId);
        txn.setType(TransactionType.PAYOUT);
        txn.setMethod(rail);
        txn.setStatus(TransactionStatus.PENDING);
        txn.setAmount(value);
        txn.setCurrency("RWF");
        txn.setProviderRef("wd_" + compactUuid());
        txn.setIdempotencyKey(key);
        txn.setPhone(phone);
        txn.setNote("Wallet withdrawal");
        try {
            transactionRepository.saveAndFlush(txn);
        } catch (DataIntegrityViolationException ex) {
            // Lost the insert race on the unique key. Return the winner only if it
            // belongs to this member, and never double-reserve the funds.
            Transaction mine = replayIfOwned(userId, key);
            if (mine != null) {
                return new Reserved(mine, true);
            }
            throw idempotencyKeyTaken();
        }

        // Reserve now: the balance drops in the same transaction as the row, so
        // the next request already sees the money as gone.
        locked.setWalletBalance(locked.getWalletBalance() - units(value));
        userRepository.saveAndFlush(locked);
        return new Reserved(txn, false);
    }

    private Map<String, Object> settlePayout(Transaction txn, TransactionMethod rail, String phone, String key) {
        // Deliberately unguarded: the caller releases the reserve in a separate
        // transaction when this throws. See withdraw().
        WalletProvider.PayoutInitiation payout = provider.payout(new WalletProvider.PayoutRequest(
                txn.getProviderRef(), txn.getUserId(), txn.getAmount(), txn.getCurrency(),
                rail.name(), phone, key));

        txn.setProviderRef(payout.providerRef());
        if ("COMPLETED".equalsIgnoreCase(payout.status())) {
            txn.setStatus(TransactionStatus.COMPLETED);
            txn.setNote("Payout completed");
        } else {
            txn.setStatus(TransactionStatus.PENDING);
            txn.setNote("Payout in progress");
        }
        transactionRepository.save(txn);
        return describe(txn);
    }

    /**
     * Gives a reserved payout's money back and records the failure.
     *
     * <p>Only a PENDING row is released. A COMPLETED row means the provider's
     * webhook already settled it, and giving the money back then would create it
     * out of thin air; a FAILED row means it was already returned.
     */
    private void releaseReserve(Transaction txn, String reason) {
        if (txn.getStatus() != TransactionStatus.PENDING) {
            log.info("[WALLET] not releasing {} because its status is {}", txn.getTxnRef(), txn.getStatus());
            return;
        }
        User locked = lockUser(txn.getUserId());
        locked.setWalletBalance(locked.getWalletBalance() + units(txn.getAmount()));
        userRepository.save(locked);
        txn.setStatus(TransactionStatus.FAILED);
        txn.setNote(reason);
        transactionRepository.save(txn);
    }

    // ---------------------------------------------------------------- webhook

    /**
     * The only place money is credited.
     *
     * <p>Signature first, then the row, then the status check. A provider that
     * delivers the same callback twice gets 200 and no second credit: the first
     * delivery already moved the row to COMPLETED.
     */
    @Transactional
    public Map<String, Object> handleWebhook(String signature, String rawBody) {
        WalletProvider.WebhookEvent event;
        try {
            event = provider.verifyWebhook(signature, rawBody);
        } catch (WalletProviderException ex) {
            throw new ApiException(ex.getMessage(), HttpStatus.BAD_REQUEST);
        }

        Transaction txn = transactionRepository.findByProviderRef(event.providerRef())
                .orElse(null);
        if (txn == null) {
            throw new ApiException("Unknown transaction reference", HttpStatus.NOT_FOUND);
        }

        // Replay-safe. A FAILED row is not resurrected either: a late "success"
        // after we recorded "failed" is a provider inconsistency we must not
        // silently turn into a credit.
        if (txn.getStatus() == TransactionStatus.COMPLETED || txn.getStatus() == TransactionStatus.FAILED) {
            log.info("[WALLET] webhook for {} ignored (status already {})",
                    txn.getTxnRef(), txn.getStatus());
            return webhookResult(txn, true);
        }

        User locked = lockUser(txn.getUserId());
        if ("COMPLETED".equalsIgnoreCase(event.status())) {
            BigDecimal credit = txn.getAmount();
            if (event.amount() != null && event.amount().compareTo(txn.getAmount()) != 0) {
                // The provider settled a different amount than we asked for. Credit
                // the smaller of the two rather than over-crediting.
                credit = event.amount().min(txn.getAmount());
                log.warn("[WALLET] {} settled at {} but expected {}; crediting {}",
                        txn.getTxnRef(), event.amount(), txn.getAmount(), credit);
            }
            if (txn.getType() == TransactionType.WALLET_TOPUP) {
                locked.setWalletBalance(locked.getWalletBalance() + units(credit));
            }
            txn.setStatus(TransactionStatus.COMPLETED);
            txn.setNote(txn.getType() == TransactionType.WALLET_TOPUP
                    ? "Deposit completed" : "Payout completed");
        } else {
            if (txn.getType() == TransactionType.PAYOUT) {
                locked.setWalletBalance(locked.getWalletBalance() + units(txn.getAmount()));
            }
            txn.setStatus(TransactionStatus.FAILED);
            txn.setNote("Provider reported: " + event.status());
        }
        userRepository.save(locked);
        transactionRepository.save(txn);
        return webhookResult(txn, false);
    }

    private Map<String, Object> webhookResult(Transaction txn, boolean replay) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("transactionId", txn.getId());
        result.put("reference", txn.getTxnRef());
        result.put("status", txn.getStatus().name());
        result.put("replay", replay);
        result.put("credited", txn.getStatus() == TransactionStatus.COMPLETED
                && txn.getType() == TransactionType.WALLET_TOPUP);
        return result;
    }

    // ------------------------------------------------------------------ list

    @Transactional(readOnly = true)
    public Page<Map<String, Object>> transactions(Long userId, int page, int size) {
        int safeSize = Math.max(1, Math.min(size, 100));
        return transactionRepository
                .findByUserIdOrderByCreatedAtDesc(userId, PageRequest.of(Math.max(0, page), safeSize))
                .map(this::describe);
    }

    /** The wire shape of one movement, in the vocabulary the UI uses. */
    private Map<String, Object> describe(Transaction txn) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", txn.getId());
        row.put("reference", txn.getTxnRef());
        row.put("type", txn.getType() == TransactionType.WALLET_TOPUP ? "deposit" : "withdrawal");
        row.put("method", txn.getMethod() == null ? null : txn.getMethod().name());
        row.put("amount", txn.getAmount());
        row.put("currency", txn.getCurrency());
        row.put("status", txn.getStatus().name());
        row.put("phone", txn.getPhone());
        row.put("note", txn.getNote());
        row.put("createdAt", txn.getCreatedAt());
        row.put("updatedAt", txn.getUpdatedAt());
        return row;
    }

    // ----------------------------------------------------------------- guards

    /**
     * The transaction this member already created for {@code key}, or null.
     *
     * <p>The owner check is the point of this method: the unique index on
     * {@code idempotency_key} is global, so without the filter a guessed or
     * reused key would hand one member another member's transaction, phone
     * number and amount.
     */
    private Transaction replayIfOwned(Long userId, String key) {
        if (key == null || userId == null) {
            return null;
        }
        return transactionRepository.findByIdempotencyKey(key)
                .filter(t -> userId.equals(t.getUserId()))
                .orElse(null);
    }

    private ApiException idempotencyKeyTaken() {
        return new ApiException("This request has already been submitted. "
                + "Check your wallet for its status.", HttpStatus.CONFLICT, "IDEMPOTENCY_KEY_TAKEN");
    }

    private User lockUser(Long userId) {
        // Must map the row to the entity. A native query without a result type
        // returns Object[] (one element per column) and the cast to User throws,
        // which took down every withdrawal and every webhook credit.
        return (User) entityManager
                .createNativeQuery("SELECT * FROM users WHERE id = :id FOR UPDATE", User.class)
                .setParameter("id", userId)
                .getSingleResult();
    }

    private BigDecimal requirePositiveAmount(BigDecimal amount) {
        if (amount == null) {
            throw new ApiException("Enter an amount", HttpStatus.BAD_REQUEST);
        }
        if (amount.signum() <= 0) {
            throw new ApiException("The amount must be greater than zero", HttpStatus.BAD_REQUEST);
        }
        return amount.setScale(2, RoundingMode.HALF_UP);
    }

    private TransactionMethod parseMethod(String method) {
        if (method == null || method.isBlank()) {
            throw new ApiException("Choose a payment method", HttpStatus.BAD_REQUEST);
        }
        try {
            return TransactionMethod.valueOf(method.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new ApiException("Choose a payment method", HttpStatus.BAD_REQUEST);
        }
    }

    private String requirePhone(TransactionMethod rail, String phone) {
        if (rail != TransactionMethod.MOBILE_MONEY) {
            return blankToNull(phone);
        }
        if (phone == null || phone.isBlank()) {
            throw new ApiException("Enter the mobile money number to receive the payout",
                    HttpStatus.BAD_REQUEST);
        }
        String digits = phone.replaceAll("[^0-9+]", "");
        if (digits.replace("+", "").length() < 9) {
            throw new ApiException("That mobile money number does not look right",
                    HttpStatus.BAD_REQUEST);
        }
        return digits;
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private String compactUuid() {
        return UUID.randomUUID().toString().replace("-", "");
    }

    /**
     * A transaction reference that fits {@code transactions.txn_ref varchar(30)}
     * (also UNIQUE). The raw {@code compactUuid()} is 32 chars, so
     * {@code prefix + uuid} overflowed the column and made every deposit and
     * withdrawal fail to persist on a migration-built database.
     */
    private String txnRef(String prefix) {
        String hex = compactUuid().toUpperCase(Locale.ROOT);
        return prefix + hex.substring(0, Math.min(hex.length(), 30 - prefix.length()));
    }

    /**
     * The ledger records exact amounts as BigDecimal; the cached balance column is
     * whole currency units (RWF has no minor unit in circulation). Rounding once,
     * here, keeps the two representations from drifting by a cent per movement.
     */
    private long units(BigDecimal amount) {
        return amount.setScale(0, RoundingMode.HALF_UP).longValueExact();
    }
}