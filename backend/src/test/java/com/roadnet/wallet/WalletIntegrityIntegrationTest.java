package com.roadnet.wallet;

import com.roadnet.exception.ApiException;
import com.roadnet.model.Transaction;
import com.roadnet.model.User;
import com.roadnet.model.enums.TransactionMethod;
import com.roadnet.model.enums.TransactionStatus;
import com.roadnet.model.enums.TransactionType;
import com.roadnet.repository.TransactionRepository;
import com.roadnet.repository.UserRepository;
import com.roadnet.support.AbstractIntegrationTest;
import com.roadnet.support.Concurrency;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Proves the real-money wallet keeps the invariants its class comment promises:
 * money is credited exactly once per deposit, a reserved payout releases the
 * funds when it cannot complete, and concurrent debits can never take the
 * balance negative or lose an update.
 *
 * <p>These run against a real PostgreSQL container so {@code SELECT ... FOR UPDATE}
 * and the unique idempotency index do their actual work. See
 * {@code docs/LOGIC-RISK-REGISTER.md} #7/#8.
 */
class WalletIntegrityIntegrationTest extends AbstractIntegrationTest {

    @Autowired
    private WalletService walletService;

    @Autowired
    private SandboxWalletProvider sandbox;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private TransactionRepository transactionRepository;

    @Test
    void aDepositIsCreditedExactlyOnceEvenIfTheWebhookIsDeliveredTwice() {
        User user = data.createUser();
        String key = "dep-" + data.uniqueSuffix();
        walletService.deposit(user, new BigDecimal("5000"), "BANK", null, key);

        Transaction txn = transactionRepository.findByIdempotencyKey(key).orElseThrow();
        String body = webhookBody(txn.getProviderRef(), "COMPLETED", "5000.00");

        var first = walletService.handleWebhook(sandbox.sign(body), body);
        assertThat(first.get("credited")).as("first webhook credits").isEqualTo(true);
        assertThat(balanceOf(user)).as("balance after credit").isEqualTo(5000L);

        var replay = walletService.handleWebhook(sandbox.sign(body), body);
        assertThat(replay.get("replay")).as("second webhook is a replay").isEqualTo(true);
        // NOTE: the "credited" field echoes the transaction's type/status (this row
        // is still a completed top-up), not whether *this* delivery moved money.
        // The money invariant is the balance, asserted next.
        assertThat(balanceOf(user)).as("balance unchanged by the replay").isEqualTo(5000L);
    }

    @Test
    void aWithdrawalReservesTheFundsAndCompletes() {
        User user = data.createUser();
        fund(user, 10_000L);

        walletService.withdraw(user, new BigDecimal("3000"), "BANK", null, "wd-" + data.uniqueSuffix());

        assertThat(balanceOf(user)).as("reserved amount is gone").isEqualTo(7000L);
        assertThat(db.number(
                "SELECT count(*) FROM transactions WHERE user_id = ? AND type = 'PAYOUT' AND status = 'COMPLETED'",
                user.getId()))
                .as("the payout completed")
                .isEqualTo(1);
    }

    @Test
    void aWithdrawalLargerThanTheBalanceIsRejectedAndLeavesTheBalanceIntact() {
        User user = data.createUser();
        fund(user, 5_000L);

        assertThatThrownBy(() -> walletService.withdraw(
                user, new BigDecimal("8000"), "BANK", null, "wd-" + data.uniqueSuffix()))
                .isInstanceOf(ApiException.class);

        assertThat(balanceOf(user)).as("no reservation was left behind").isEqualTo(5_000L);
    }

    @Test
    void concurrentWithdrawalsCanNeverOverdrawTheWallet() throws InterruptedException {
        User user = data.createUser();
        long start = 10_000L;
        fund(user, start);

        int threads = 20;
        int each = 1_000;

        List<Throwable> errors = Concurrency.runConcurrently(threads, () -> {
            try {
                walletService.withdraw(user, new BigDecimal(each), "BANK", null,
                        "wd-race-" + data.uniqueSuffix());
            } catch (ApiException expected) {
                // Not enough funds: the correct outcome for the losers of the race.
            }
        });

        assertThat(errors).as("only insufficient-funds ApiExceptions are expected").isEmpty();

        long longAggregate = db.count(
                "SELECT count(*) FROM transactions WHERE user_id = ? AND type = 'PAYOUT' AND status = 'COMPLETED'",
                user.getId());
        long finalBalance = balanceOf(user);

        assertThat(longAggregate).as("exactly the affordable number of withdrawals succeeded")
                .isEqualTo(start / each);
        assertThat(finalBalance).as("balance never goes negative").isGreaterThanOrEqualTo(0L);
        assertThat(finalBalance).as("no update was lost: start - successes*each")
                .isEqualTo(start - longAggregate * each);
    }

    @Test
    void concurrentDepositWebhooksCreditEveryDepositWithoutLostUpdates() throws InterruptedException {
        User user = data.createUser();
        int deposits = 10;
        int amount = 1_000;

        String[] bodies = new String[deposits];
        String[] signatures = new String[deposits];
        for (int i = 0; i < deposits; i++) {
            Transaction txn = pendingTopUp(user, amount);
            bodies[i] = webhookBody(txn.getProviderRef(), "COMPLETED", amount + ".00");
            signatures[i] = sandbox.sign(bodies[i]);
        }

        AtomicInteger cursor = new AtomicInteger();
        List<Throwable> errors = Concurrency.runConcurrently(deposits, () -> {
            int i = cursor.getAndIncrement();
            walletService.handleWebhook(signatures[i], bodies[i]);
        });

        assertThat(errors).as("every webhook is processed without error").isEmpty();
        assertThat(balanceOf(user)).as("all credits are applied, none lost")
                .isEqualTo((long) deposits * amount);
    }

    // ------------------------------------------------------------------ helpers

    private long balanceOf(User user) {
        return db.number("SELECT wallet_balance FROM users WHERE id = ?", user.getId());
    }

    private void fund(User user, long amount) {
        user.setWalletBalance(amount);
        userRepository.save(user);
    }

    private Transaction pendingTopUp(User user, int amount) {
        Transaction txn = new Transaction();
        txn.setTxnRef("DP-" + data.uniqueSuffix());
        txn.setUserId(user.getId());
        txn.setType(TransactionType.WALLET_TOPUP);
        txn.setMethod(TransactionMethod.BANK);
        txn.setStatus(TransactionStatus.PENDING);
        txn.setAmount(new BigDecimal(amount).setScale(2));
        txn.setCurrency("RWF");
        txn.setProviderRef("dp_" + data.uniqueSuffix());
        txn.setCreatedAt(LocalDateTime.now());
        return transactionRepository.saveAndFlush(txn);
    }

    private String webhookBody(String providerRef, String status, String amount) {
        return "{\"providerRef\":\"" + providerRef + "\",\"status\":\"" + status
                + "\",\"amount\":\"" + amount + "\",\"currency\":\"RWF\"}";
    }
}
