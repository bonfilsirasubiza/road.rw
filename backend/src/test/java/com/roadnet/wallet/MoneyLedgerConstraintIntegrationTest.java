package com.roadnet.wallet;

import com.roadnet.model.Transaction;
import com.roadnet.model.User;
import com.roadnet.model.enums.TransactionMethod;
import com.roadnet.model.enums.TransactionStatus;
import com.roadnet.model.enums.TransactionType;
import com.roadnet.repository.TransactionRepository;
import com.roadnet.repository.UserRepository;
import com.roadnet.rewards.service.WalletWithdrawalService;
import com.roadnet.support.AbstractIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Money flows that write values the database must accept.
 *
 * <p>Both cases were flagged in {@code docs/LOGIC-RISK-REGISTER.md}: the CHECK
 * constraints in the migrations do not list every value the code writes, so a
 * migration-built database (i.e. production) rejects them.
 */
class MoneyLedgerConstraintIntegrationTest extends AbstractIntegrationTest {

    private static final String TREASURY_EMAIL = "treasury@roadnet.local";

    @Autowired
    private WalletService walletService;

    @Autowired
    private WalletWithdrawalService withdrawalService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private TransactionRepository transactionRepository;

    @Test
    void theTransactionsTypeConstraintListsWalletTopUp() {
        String def = db.text(
                "SELECT pg_get_constraintdef(oid) FROM pg_constraint WHERE conname = 'transactions_type_check'");
        assertThat(def).as("transactions_type_check definition").contains("WALLET_TOPUP");
    }

    @Test
    void aWalletTopUpTransactionRowCommits() {
        User user = data.createUser();

        Transaction txn = new Transaction();
        txn.setTxnRef("DP-" + data.uniqueSuffix());
        txn.setUserId(user.getId());
        txn.setType(TransactionType.WALLET_TOPUP);
        txn.setMethod(TransactionMethod.BANK);
        txn.setStatus(TransactionStatus.PENDING);
        txn.setAmount(new BigDecimal("5000.00"));
        txn.setCurrency("RWF");
        txn.setCreatedAt(LocalDateTime.now());
        txn.setProviderRef("dp_" + data.uniqueSuffix());
        txn.setIdempotencyKey("diag-" + data.uniqueSuffix());

        transactionRepository.saveAndFlush(txn);

        assertThat(db.count(
                "SELECT count(*) FROM transactions WHERE user_id = ? AND type = 'WALLET_TOPUP'",
                user.getId()))
                .isEqualTo(1);
    }

    @Test
    void aWalletTopUpIsPersistedThroughTheService() {
        User user = data.createUser();

        walletService.deposit(user, new BigDecimal("5000"), "BANK", null,
                "topup-" + data.uniqueSuffix());

        assertThat(db.count(
                "SELECT count(*) FROM transactions WHERE user_id = ? AND type = 'WALLET_TOPUP'",
                user.getId()))
                .as("a WALLET_TOPUP transaction row commits")
                .isEqualTo(1);
    }

    @Test
    void aCashOutBooksItsFeeToTheTreasuryLedger() {
        User user = data.createUser();
        user.setWalletBalance(100_000L);
        userRepository.save(user);
        ensureTreasuryExists();

        withdrawalService.request(user.getId(), 5_000L, "BANK", "ACC-123");

        long treasuryId = db.number("SELECT id FROM users WHERE email = ?", TREASURY_EMAIL);
        assertThat(db.count(
                "SELECT count(*) FROM wallet_ledger_entries WHERE user_id = ? AND kind = 'WITHDRAWAL_FEE'",
                treasuryId))
                .as("the cash-out fee is booked to the treasury as WITHDRAWAL_FEE")
                .isEqualTo(1);
    }

    private void ensureTreasuryExists() {
        if (userRepository.findByEmail(TREASURY_EMAIL).isPresent()) {
            return;
        }
        User treasury = data.newUser();
        treasury.setEmail(TREASURY_EMAIL);
        treasury.setUsername("treasury-" + data.uniqueSuffix());
        userRepository.save(treasury);
    }
}
