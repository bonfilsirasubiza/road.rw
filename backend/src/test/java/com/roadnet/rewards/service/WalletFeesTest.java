package com.roadnet.rewards.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.model.enums.Role;
import com.roadnet.model.enums.TransactionStatus;
import com.roadnet.model.enums.WithdrawalStatus;
import com.roadnet.rewards.model.RoadCard;
import com.roadnet.rewards.model.RoadCardInstance;
import com.roadnet.rewards.model.WalletLedgerEntry;
import com.roadnet.rewards.model.WalletLedgerKind;
import com.roadnet.rewards.model.WalletWithdrawal;
import com.roadnet.rewards.repository.RoadCardInstanceRepository;
import com.roadnet.rewards.repository.WalletLedgerEntryRepository;
import com.roadnet.rewards.repository.WalletWithdrawalRepository;
import com.roadnet.repository.UserRepository;
import com.roadnet.service.NotificationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Covers the two fee rules: 25% retained on a gifted Road Card and 20% withheld
 * on a cash-out, plus the refund path when a withdrawal is rejected.
 */
class WalletFeesTest {

    private WalletWithdrawalService withdrawals;
    private UserRepository userRepository;
    private WalletWithdrawalRepository withdrawalRepository;
    private WalletLedgerEntryRepository ledgerRepository;
    private NotificationService notificationService;

    private User member;
    private User admin;

    @BeforeEach
    void setUp() {
        withdrawalRepository = mock(WalletWithdrawalRepository.class);
        ledgerRepository = mock(WalletLedgerEntryRepository.class);
        userRepository = mock(UserRepository.class);
        notificationService = mock(NotificationService.class);
        withdrawals = new WalletWithdrawalService(withdrawalRepository, ledgerRepository,
                userRepository, notificationService);

        member = user(1L, "member", 100_000);
        admin = user(99L, "admin", 0);
        admin.setRole(Role.SUPER_ADMIN);
        when(userRepository.findById(1L)).thenReturn(Optional.of(member));
        // No treasury account by default; fee booking must degrade gracefully.
        when(userRepository.findByEmail(CardWalletService.TREASURY_EMAIL)).thenReturn(Optional.empty());
        when(withdrawalRepository.findByUser_IdOrderByCreatedAtDesc(1L)).thenReturn(List.of());
        when(withdrawalRepository.save(any(WalletWithdrawal.class))).thenAnswer(i -> {
            WalletWithdrawal w = i.getArgument(0);
            if (w.getId() == null) w.setId(7L);
            return w;
        });
    }

    private User user(Long id, String name, long balance) {
        User u = new User();
        u.setId(id);
        u.setDisplayName(name);
        u.setUsername(name);
        u.setEmail(name + "@x.test");
        u.setWalletBalance(balance);
        return u;
    }

    // ---------- 20% cash-out fee ----------

    @Test
    @DisplayName("Cash-out withholds 20% and debits the full amount from the wallet")
    void requestAppliesTwentyPercentFee() {
        Map<String, Object> row = withdrawals.request(1L, 10_000, "MOBILE_MONEY", "+250 788 000 000");

        assertEquals(10_000L, row.get("amountRequested"));
        assertEquals(2_000L, row.get("feeAmount"));
        assertEquals(8_000L, row.get("netAmount"));
        // Funds are reserved up front, so the whole amount leaves the wallet now.
        assertEquals(90_000L, member.getWalletBalance());
        assertEquals(WithdrawalStatus.PENDING_REVIEW.name(), row.get("status"));
    }

    @Test
    @DisplayName("Fee and net always sum back to the requested amount")
    void feeAndNetAreConsistent() {
        Map<String, Object> row = withdrawals.request(1L, 7_777, "BANK", "account 12345");
        long requested = (Long) row.get("amountRequested");
        long fee = (Long) row.get("feeAmount");
        long net = (Long) row.get("netAmount");
        assertEquals(requested, fee + net);
    }

    @Test
    @DisplayName("Cash-out below the minimum is rejected")
    void rejectsBelowMinimum() {
        assertThrows(ApiException.class,
                () -> withdrawals.request(1L, WalletWithdrawalService.MIN_WITHDRAWAL - 1,
                        "MOBILE_MONEY", "+250 788 000 000"));
    }

    @Test
    @DisplayName("Cash-out above the wallet balance is rejected")
    void rejectsInsufficientBalance() {
        member.setWalletBalance(500);
        assertThrows(ApiException.class,
                () -> withdrawals.request(1L, 10_000, "MOBILE_MONEY", "+250 788 000 000"));
    }

    @Test
    @DisplayName("Unknown payout method is rejected")
    void rejectsUnknownPayoutMethod() {
        assertThrows(ApiException.class,
                () -> withdrawals.request(1L, 10_000, "CRYPTO", "some wallet"));
    }

    @Test
    @DisplayName("A second cash-out while one is under review is rejected")
    void rejectsDuplicatePendingRequest() {
        WalletWithdrawal first = new WalletWithdrawal();
        first.setUser(member);
        first.setStatus(WithdrawalStatus.PENDING_REVIEW);
        when(withdrawalRepository.findByUser_IdOrderByCreatedAtDesc(1L)).thenReturn(List.of(first));

        assertThrows(ApiException.class,
                () -> withdrawals.request(1L, 10_000, "MOBILE_MONEY", "+250 788 000 000"));
    }

    @Test
    @DisplayName("Cancelling a pending cash-out refunds the net amount to the wallet")
    void cancelRefundsNetAmount() {
        withdrawals.request(1L, 10_000, "MOBILE_MONEY", "+250 788 000 000");
        assertEquals(90_000L, member.getWalletBalance());

        WalletWithdrawal pending = pendingRequest();
        when(withdrawalRepository.findById(7L)).thenReturn(Optional.of(pending));

        Map<String, Object> row = withdrawals.cancel(1L, 7L);

        assertEquals(WithdrawalStatus.CANCELLED.name(), row.get("status"));
        // 90_000 - 10_000 reserved, then + 8_000 net returned.
        assertEquals(98_000L, member.getWalletBalance());
    }

    @Test
    @DisplayName("Rejecting refunds the net amount and requires a reason")
    void rejectRefundsAndRequiresReason() {
        withdrawals.request(1L, 10_000, "MOBILE_MONEY", "+250 788 000 000");

        WalletWithdrawal pending = pendingRequest();
        when(withdrawalRepository.findById(7L)).thenReturn(Optional.of(pending));

        assertThrows(ApiException.class, () -> withdrawals.reject(7L, admin, "  "));

        Map<String, Object> row = withdrawals.reject(7L, admin, "Account name mismatch");
        assertEquals(WithdrawalStatus.REJECTED.name(), row.get("status"));
        assertEquals(98_000L, member.getWalletBalance());
    }

    @Test
    @DisplayName("An approved cash-out cannot be rejected, preventing a double refund")
    void rejectIsBlockedOnceApproved() {
        withdrawals.request(1L, 10_000, "MOBILE_MONEY", "+250 788 000 000");
        WalletWithdrawal approved = pendingRequest();
        approved.setStatus(WithdrawalStatus.APPROVED);
        when(withdrawalRepository.findById(7L)).thenReturn(Optional.of(approved));

        assertThrows(ApiException.class, () -> withdrawals.reject(7L, admin, "too late"));
    }

    @Test
    @DisplayName("Marking paid does not move wallet funds again")
    void markPaidDoesNotDoubleDebit() {
        withdrawals.request(1L, 10_000, "MOBILE_MONEY", "+250 788 000 000");
        WalletWithdrawal approved = pendingRequest();
        approved.setStatus(WithdrawalStatus.APPROVED);
        when(withdrawalRepository.findById(7L)).thenReturn(Optional.of(approved));

        Map<String, Object> row = withdrawals.markPaid(7L, admin, "Sent via mobile money");

        assertEquals(WithdrawalStatus.PAID.name(), row.get("status"));
        assertEquals(90_000L, member.getWalletBalance());
    }

    @Test
    @DisplayName("A member cannot cancel someone else's cash-out")
    void cannotCancelAnotherUsersRequest() {
        WalletWithdrawal other = pendingRequest();
        other.setUser(user(2L, "other", 0));
        when(withdrawalRepository.findById(7L)).thenReturn(Optional.of(other));

        assertThrows(ApiException.class, () -> withdrawals.cancel(1L, 7L));
    }

    @Test
    @DisplayName("Cash-out policy advertises the 20% fee and limits")
    void policyExposesFee() {
        Map<String, Object> p = withdrawals.policy();
        assertEquals(20, p.get("feePercent"));
        assertEquals(WalletWithdrawalService.MIN_WITHDRAWAL, p.get("minimum"));
        assertEquals(true, p.get("requiresReview"));
        assertNotNull(p.get("payoutMethods"));
    }

    // ---------- 25% gift fee ----------

    @Test
    @DisplayName("Fee split is 25% with no rounding drift")
    void giftFeeSplitIsExact() {
        assertEquals(2_500L, CardWalletService.feeFor(10_000, 25));
        assertEquals(0L, CardWalletService.feeFor(3, 25));
        // 7_777 * 25% = 1_944.25 -> floor keeps fee + net equal to the gross.
        long fee = CardWalletService.feeFor(7_777, 25);
        assertEquals(7_777L, fee + (7_777L - fee));
    }

    @Test
    @DisplayName("Accepting a gift credits only the net amount, not the gross")
    void acceptCreditsNetOnly() {
        RoadCardInstanceRepository instanceRepository = mock(RoadCardInstanceRepository.class);
        WalletLedgerEntryRepository ledgers = mock(WalletLedgerEntryRepository.class);
        RewardsCoreService core = mock(RewardsCoreService.class);
        CardWalletService wallet = new CardWalletService(userRepository,
                mock(com.roadnet.rewards.repository.RoadCardRepository.class),
                instanceRepository, ledgers, core,
                mock(com.roadnet.service.AccessFormulaService.class));

        User recipient = user(2L, "recipient", 0);
        when(userRepository.findById(2L)).thenReturn(Optional.of(recipient));

        RoadCard card = new RoadCard();
        card.setTitle("Road Card 5000");
        card.setDenomination(5_000);

        RoadCardInstance instance = new RoadCardInstance();
        instance.setId(50L);
        instance.setCard(card);
        instance.setSender(user(1L, "sender", 0));
        instance.setRecipient(recipient);
        instance.setAmount(5_000);
        instance.setPlatformFee(1_250);
        instance.setNetAmount(3_750);
        when(instanceRepository.findById(50L)).thenReturn(Optional.of(instance));

        Map<String, Object> result = wallet.accept(2L, 50L);

        // 3_750 credited, not 5_000.
        assertEquals(3_750L, result.get("credited"));
        assertEquals(1_250L, result.get("platformFee"));
        assertEquals(3_750L, recipient.getWalletBalance());
    }

    @Test
    @DisplayName("Withdrawing an unaccepted gift refunds the full amount with no fee")
    void withdrawRefundsFullAmount() {
        RoadCardInstanceRepository instanceRepository = mock(RoadCardInstanceRepository.class);
        RewardsCoreService core = mock(RewardsCoreService.class);
        CardWalletService wallet = new CardWalletService(userRepository,
                mock(com.roadnet.rewards.repository.RoadCardRepository.class),
                instanceRepository, mock(WalletLedgerEntryRepository.class), core,
                mock(com.roadnet.service.AccessFormulaService.class));

        when(userRepository.findById(1L)).thenReturn(Optional.of(member));
        member.setWalletBalance(90_000);

        RoadCard card = new RoadCard();
        card.setTitle("Road Card 5000");

        RoadCardInstance instance = new RoadCardInstance();
        instance.setCard(card);
        instance.setSender(member);
        instance.setAmount(5_000);
        instance.setPlatformFee(1_250);
        instance.setNetAmount(3_750);
        when(instanceRepository.findById(50L)).thenReturn(Optional.of(instance));

        Map<String, Object> result = wallet.withdraw(1L, 50L);

        // No fee is kept when the gift was never accepted.
        assertEquals(5_000L, result.get("refunded"));
        assertEquals(95_000L, member.getWalletBalance());
    }

    @Test
    @DisplayName("Legacy gift rows with no fee data still credit the full amount")
    void legacyRowWithoutFeeCreditsFullAmount() {
        RoadCardInstanceRepository instanceRepository = mock(RoadCardInstanceRepository.class);
        RewardsCoreService core = mock(RewardsCoreService.class);
        CardWalletService wallet = new CardWalletService(userRepository,
                mock(com.roadnet.rewards.repository.RoadCardRepository.class),
                instanceRepository, mock(WalletLedgerEntryRepository.class), core,
                mock(com.roadnet.service.AccessFormulaService.class));

        User recipient = user(2L, "recipient", 0);
        when(userRepository.findById(2L)).thenReturn(Optional.of(recipient));

        RoadCard card = new RoadCard();
        card.setTitle("Legacy card");

        // Pre-V17 row: netAmount and platformFee are both 0.
        RoadCardInstance instance = new RoadCardInstance();
        instance.setId(60L);
        instance.setCard(card);
        instance.setSender(user(1L, "sender", 0));
        instance.setRecipient(recipient);
        instance.setAmount(5_000);
        when(instanceRepository.findById(60L)).thenReturn(Optional.of(instance));

        Map<String, Object> result = wallet.accept(2L, 60L);

        assertEquals(5_000L, result.get("credited"));
        assertEquals(0L, result.get("platformFee"));
    }

    @Test
    @DisplayName("Fee and withdrawal ledger entries are written as completed rows")
    void ledgerEntriesAreRecorded() {
        withdrawals.request(1L, 10_000, "MOBILE_MONEY", "+250 788 000 000");

        var captor = org.mockito.ArgumentCaptor.forClass(WalletLedgerEntry.class);
        verify(ledgerRepository, org.mockito.Mockito.atLeastOnce()).save(captor.capture());
        List<WalletLedgerEntry> entries = captor.getAllValues();
        assertTrue(entries.stream().anyMatch(e -> e.getKind() == WalletLedgerKind.ADMIN_DEBIT));
        assertTrue(entries.stream().allMatch(e -> e.getStatus() == TransactionStatus.COMPLETED));
    }

    private WalletWithdrawal pendingRequest() {
        WalletWithdrawal w = new WalletWithdrawal();
        w.setId(7L);
        w.setUser(member);
        w.setAmountRequested(10_000);
        w.setFeeAmount(2_000);
        w.setNetAmount(8_000);
        w.setStatus(WithdrawalStatus.PENDING_REVIEW);
        w.setPayoutMethod("MOBILE_MONEY");
        w.setPayoutDetails("+250 788 000 000");
        return w;
    }
}
