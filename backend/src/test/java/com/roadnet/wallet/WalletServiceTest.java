package com.roadnet.wallet;

import com.roadnet.exception.ApiException;
import com.roadnet.model.Transaction;
import com.roadnet.model.User;
import com.roadnet.model.enums.SubscriptionTier;
import com.roadnet.model.enums.TransactionMethod;
import com.roadnet.model.enums.TransactionStatus;
import com.roadnet.model.enums.TransactionType;
import com.roadnet.repository.TransactionRepository;
import com.roadnet.repository.UserRepository;
import com.roadnet.service.VerificationGate;
import jakarta.persistence.EntityManager;
import jakarta.persistence.Query;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.SimpleTransactionStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/**
 * Wallet money rules: nothing is credited without a webhook, a failed payout gives
 * the reserved money back, and an idempotency key can only ever replay the
 * member's own request.
 *
 * <p>Transactions are simulated with a transaction manager that just runs the
 * callback, so these tests exercise the service's ordering rules without a
 * database. The row lock is mocked to return the in-memory user, which is what
 * {@code SELECT ... FOR UPDATE} does.
 */
class WalletServiceTest {

    private TransactionRepository transactions;
    private UserRepository users;
    private WalletProvider provider;
    private VerificationGate gate;
    private EntityManager entityManager;
    private Query nativeQuery;
    private User user;
    /** Stand-in for the table: a saved row is findable by id, as in a real transaction. */
    private final Map<Long, Transaction> store = new HashMap<>();
    private long nextId = 1;

    private final AtomicInteger balance = new AtomicInteger(50_000);

    @BeforeEach
    void setUp() {
        transactions = mock(TransactionRepository.class);
        users = mock(UserRepository.class);
        provider = mock(WalletProvider.class);
        gate = mock(VerificationGate.class);
        entityManager = mock(EntityManager.class);
        nativeQuery = mock(Query.class);

        user = new User();
        user.setId(7L);
        user.setEmail("member@example.com");
        user.setVerified(true);
        user.setSubscriptionTier(SubscriptionTier.GOLD);
        user.setWalletBalance(balance.get());

        when(entityManager.createNativeQuery(anyString())).thenReturn(nativeQuery);
        // lockUser uses the typed overload (SELECT ... FOR UPDATE mapped to User),
        // so the two-arg createNativeQuery must return the mocked query too.
        when(entityManager.createNativeQuery(anyString(), any(Class.class))).thenReturn(nativeQuery);
        when(nativeQuery.setParameter(anyString(), any())).thenReturn(nativeQuery);
        // The row lock returns the same in-memory user, carrying the live balance.
        when(nativeQuery.getSingleResult()).thenAnswer(i -> user);
        when(provider.supports(TransactionMethod.MOBILE_MONEY.name())).thenReturn(true);
        when(transactions.findByIdempotencyKey(anyString())).thenReturn(Optional.empty());
        when(transactions.findById(anyLong())).thenAnswer(i -> Optional.ofNullable(store.get(i.getArgument(0))));
        when(transactions.save(any(Transaction.class))).thenAnswer(i -> {
            Transaction t = i.getArgument(0);
            if (t.getId() == null) {
                t.setId(nextId++);
            }
            store.put(t.getId(), t);
            return t;
        });
        when(transactions.saveAndFlush(any(Transaction.class))).thenAnswer(i -> {
            Transaction t = i.getArgument(0);
            if (t.getId() == null) {
                t.setId(nextId++);
            }
            store.put(t.getId(), t);
            return t;
        });
        when(users.save(any(User.class))).thenAnswer(i -> i.getArgument(0));
        when(users.saveAndFlush(any(User.class))).thenAnswer(i -> i.getArgument(0));
        when(users.findById(anyLong())).thenReturn(Optional.of(user));
    }

    private WalletService service() {
        PlatformTransactionManager manager = new PlatformTransactionManager() {
            @Override
            public org.springframework.transaction.TransactionStatus getTransaction(
                    org.springframework.transaction.TransactionDefinition def) {
                return new SimpleTransactionStatus();
            }

            @Override
            public void commit(org.springframework.transaction.TransactionStatus status) {
                /* nothing buffered in these tests */
            }

            @Override
            public void rollback(org.springframework.transaction.TransactionStatus status) {
                /* nothing buffered in these tests */
            }
        };
        WalletService service = new WalletService(transactions, users, provider, gate, manager, 1000);
        ReflectionTestUtils.setField(service, "entityManager", entityManager);
        return service;
    }

    private Transaction seed(TransactionType type, TransactionStatus status, BigDecimal amount, String key) {
        Transaction t = new Transaction();
        t.setId(System.nanoTime());
        t.setTxnRef("T-1");
        t.setUserId(7L);
        t.setType(type);
        t.setStatus(status);
        t.setAmount(amount);
        t.setCurrency("RWF");
        t.setMethod(TransactionMethod.MOBILE_MONEY);
        t.setProviderRef("ref-1");
        t.setIdempotencyKey(key);
        t.setPhone("+250788000000");
        t.setCreatedAt(LocalDateTime.now());
        return t;
    }

    @Test
    @DisplayName("a deposit does not touch the balance until the webhook arrives")
    void depositIsNotCreditedImmediately() {
        when(provider.initiateDeposit(any())).thenReturn(
                new WalletProvider.DepositInitiation("ref-1", "PENDING", "Approve the prompt on your phone", "tok"));

        service().deposit(user, new BigDecimal("5000"), "MOBILE_MONEY", "+250788000000", "dep-1");

        assertEquals(50_000, user.getWalletBalance(),
                "the collection has started; only the webhook may credit it");
    }

    @Test
    @DisplayName("the webhook credits the balance exactly once")
    void webhookCreditsOnce() {
        Transaction txn = seed(TransactionType.WALLET_TOPUP, TransactionStatus.PENDING, new BigDecimal("5000"), "dep-1");
        when(transactions.findByProviderRef("ref-1")).thenReturn(Optional.of(txn));
        when(provider.verifyWebhook(any(), anyString())).thenReturn(
                new WalletProvider.WebhookEvent("ref-1", "COMPLETED", new BigDecimal("5000"), "RWF", "ref-1"));

        WalletService service = service();
        Map<String, Object> result = service.handleWebhook("sig", "{}");

        assertEquals(55_000, user.getWalletBalance(), "5000 RWF credited onto 50000");
        assertEquals(TransactionStatus.COMPLETED, txn.getStatus());
        assertEquals(true, result.get("credited"));

        // Same callback again: acknowledged, but no second credit.
        var replay = service.handleWebhook("sig", "{}");
        assertEquals(55_000, user.getWalletBalance(), "a replay must not double-credit");
        assertEquals(true, replay.get("replay"));
    }

    @Test
    @DisplayName("a withdrawal reserves the money before the provider is called")
    void withdrawalReservesFunds() {
        when(provider.payout(any())).thenReturn(
                new WalletProvider.PayoutInitiation("wd-1", "COMPLETED"));

        service().withdraw(user, new BigDecimal("5000"), "MOBILE_MONEY", "+250788000000", "wd-1");

        assertEquals(45_000, user.getWalletBalance(), "the reserve is spent at once");
    }

    @Test
    @DisplayName("a failed payout gives the reserved money back")
    void failedPayoutReleasesReserve() {
        when(provider.payout(any())).thenThrow(new WalletProviderException("provider is down"));

        ApiException ex = assertThrows(ApiException.class, () -> service().withdraw(
                user, new BigDecimal("5000"), "MOBILE_MONEY", "+250788000000", "wd-1"));

        assertEquals(503, ex.getStatus().value());
        assertEquals(50_000, user.getWalletBalance(),
                "a failed payout must not leave the member short of their money");
    }

    @Test
    @DisplayName("the balance can never go negative")
    void balanceNeverGoesNegative() {
        when(provider.payout(any())).thenReturn(
                new WalletProvider.PayoutInitiation("wd-2", "COMPLETED"));

        ApiException ex = assertThrows(ApiException.class, () -> service().withdraw(
                user, new BigDecimal("500000"), "MOBILE_MONEY", "+250788000000", "wd-2"));

        assertEquals(400, ex.getStatus().value());
        assertTrue(ex.getMessage().toLowerCase().contains("low"), ex.getMessage());
        assertEquals(50_000, user.getWalletBalance());
    }

    @Test
    @DisplayName("below the minimum is refused before any provider call")
    void minimumWithdrawalIsEnforced() {
        ApiException ex = assertThrows(ApiException.class, () -> service().withdraw(
                user, new BigDecimal("500"), "MOBILE_MONEY", "+250788000000", "wd-3"));

        assertEquals(400, ex.getStatus().value());
        assertEquals(50_000, user.getWalletBalance());
        org.mockito.Mockito.verify(provider, org.mockito.Mockito.never()).payout(any());
    }

    @Test
    @DisplayName("a repeated withdrawal key replays the original instead of paying twice")
    void idempotentWithdrawal() {
        Transaction existing = seed(TransactionType.PAYOUT, TransactionStatus.COMPLETED, new BigDecimal("5000"), "wd-4");
        when(transactions.findByIdempotencyKey("wd-4")).thenReturn(Optional.of(existing));

        var result = service().withdraw(user, new BigDecimal("5000"), "MOBILE_MONEY", "+250788000000", "wd-4");

        assertEquals("T-1", result.get("reference"));
        assertEquals(50_000, user.getWalletBalance(), "the replay must not reserve again");
        org.mockito.Mockito.verify(provider, org.mockito.Mockito.never()).payout(any());
    }

    @Test
    @DisplayName("somebody else's idempotency key is a conflict, not a replay")
    void foreignIdempotencyKeyIsRejected() {
        Transaction someoneElse = seed(TransactionType.PAYOUT, TransactionStatus.COMPLETED, new BigDecimal("9000"), "wd-5");
        someoneElse.setUserId(999L);
        someoneElse.setPhone("+250799999999");
        when(transactions.findByIdempotencyKey("wd-5")).thenReturn(Optional.of(someoneElse));

        ApiException ex = assertThrows(ApiException.class, () -> service().withdraw(
                user, new BigDecimal("5000"), "MOBILE_MONEY", "+250788000000", "wd-5"));

        assertEquals(409, ex.getStatus().value());
        assertTrue(!ex.getMessage().contains("+250799999999"),
                "the response must not leak another member's number");
        assertEquals(50_000, user.getWalletBalance());
    }

    @Test
    @DisplayName("an unverified email cannot move money either way")
    void unverifiedEmailIsBlocked() {
        org.mockito.Mockito.doThrow(new ApiException("Verify your email first.", org.springframework.http.HttpStatus.FORBIDDEN))
                .when(gate).requireEmailVerified(any(), anyString());

        assertThrows(ApiException.class, () -> service().withdraw(
                user, new BigDecimal("5000"), "MOBILE_MONEY", "+250788000000", "wd-6"));
        assertThrows(ApiException.class, () -> service().deposit(
                user, new BigDecimal("5000"), "MOBILE_MONEY", "+250788000000", "dep-6"));
    }

    @Test
    @DisplayName("a webhook for an unknown reference is rejected")
    void unknownWebhookReference() {
        when(transactions.findByProviderRef("nope")).thenReturn(Optional.empty());
        when(provider.verifyWebhook(any(), anyString())).thenReturn(
                new WalletProvider.WebhookEvent("nope", "COMPLETED", new BigDecimal("5000"), "RWF", "nope"));

        ApiException ex = assertThrows(ApiException.class, () -> service().handleWebhook("sig", "{}"));

        assertEquals(404, ex.getStatus().value());
        assertEquals(50_000, user.getWalletBalance(), "an unknown callback must never mint money");
    }
}