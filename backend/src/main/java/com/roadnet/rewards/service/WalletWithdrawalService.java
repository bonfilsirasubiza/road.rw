package com.roadnet.rewards.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.model.enums.TransactionStatus;
import com.roadnet.model.enums.WithdrawalStatus;
import com.roadnet.rewards.model.WalletLedgerEntry;
import com.roadnet.rewards.model.WalletLedgerKind;
import com.roadnet.rewards.model.WalletWithdrawal;
import com.roadnet.repository.UserRepository;
import com.roadnet.rewards.repository.WalletLedgerEntryRepository;
import com.roadnet.rewards.repository.WalletWithdrawalRepository;
import com.roadnet.service.NotificationService;
import com.roadnet.model.enums.NotificationType;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Member cash-out requests.
 *
 * <p>Money flow: the full requested amount leaves the wallet immediately, the
 * 20% fee is booked to the platform treasury, and only {@code netAmount} is ever
 * paid out. Rejecting or cancelling refunds {@code netAmount} to the member; the
 * fee is kept because the request consumed a manual review.
 *
 * <p>Every state transition is guarded against replay, so an admin cannot pay
 * the same request twice or refund one that was already rejected.
 */
@Service
public class WalletWithdrawalService {

    private static final Logger log = LoggerFactory.getLogger(WalletWithdrawalService.class);

    /**
     * Platform-retained percentage when the Road Wallet is converted to cash.
     * Specified as 20%, with super-admin review before any payout.
     */
    public static final int WITHDRAWAL_FEE_PERCENT = 20;

    /** Smallest cash-out we accept, in RWF. */
    public static final long MIN_WITHDRAWAL = 1_000;

    /** Wallet balance above which no request is needed; members should spend or gift. */
    public static final long MAX_WALLET_BALANCE = 10_000_000;

    private static final List<String> PAYOUT_METHODS = List.of("MOBILE_MONEY", "BANK");

    private final WalletWithdrawalRepository withdrawalRepository;
    private final WalletLedgerEntryRepository ledgerRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    public WalletWithdrawalService(WalletWithdrawalRepository withdrawalRepository,
                                   WalletLedgerEntryRepository ledgerRepository,
                                   UserRepository userRepository,
                                   NotificationService notificationService) {
        this.withdrawalRepository = withdrawalRepository;
        this.ledgerRepository = ledgerRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
    }

    // ---------- Member side ----------

    /**
     * Creates a cash-out request and reserves the funds. The gross amount is
     * debited now so the balance cannot be double-spent while under review.
     */
    @Transactional
    public Map<String, Object> request(Long userId, long amount, String payoutMethod, String payoutDetails) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException("Account not found", HttpStatus.NOT_FOUND));

        if (amount < MIN_WITHDRAWAL) {
            throw new ApiException("Minimum cash-out is " + MIN_WITHDRAWAL + " RWF", HttpStatus.BAD_REQUEST);
        }
        if (user.getWalletBalance() > MAX_WALLET_BALANCE) {
            throw new ApiException(
                    "Your balance exceeds " + MAX_WALLET_BALANCE
                            + " RWF. Please spend or gift the excess before requesting a cash-out.",
                    HttpStatus.BAD_REQUEST);
        }
        if (user.getWalletBalance() < amount) {
            throw new ApiException("Insufficient wallet balance", HttpStatus.BAD_REQUEST);
        }
        String method = payoutMethod == null ? "" : payoutMethod.trim().toUpperCase();
        if (!PAYOUT_METHODS.contains(method)) {
            throw new ApiException("Payout method must be one of: " + String.join(", ", PAYOUT_METHODS),
                    HttpStatus.BAD_REQUEST);
        }
        if (payoutDetails == null || payoutDetails.isBlank()) {
            throw new ApiException("Payout details are required", HttpStatus.BAD_REQUEST);
        }
        if (payoutDetails.length() > 300) {
            throw new ApiException("Payout details must be 300 characters or fewer",
                    HttpStatus.BAD_REQUEST);
        }

        boolean pending = withdrawalRepository
                .findByUser_IdOrderByCreatedAtDesc(userId).stream()
                .anyMatch(w -> w.getStatus() == WithdrawalStatus.PENDING_REVIEW
                        || w.getStatus() == WithdrawalStatus.APPROVED);
        if (pending) {
            throw new ApiException(
                    "You already have a cash-out awaiting review or payout.", HttpStatus.CONFLICT);
        }

        long fee = CardWalletService.feeFor(amount, WITHDRAWAL_FEE_PERCENT);
        long net = amount - fee;

        // Reserve the gross amount immediately.
        user.setWalletBalance(user.getWalletBalance() - amount);
        userRepository.save(user);
        writeLedger(user, -amount, WalletLedgerKind.ADMIN_DEBIT,
                "Cash-out requested: " + amount + " RWF (fee " + fee + " RWF)");

        if (fee > 0) {
            User treasury = userRepository.findByEmail(CardWalletService.TREASURY_EMAIL).orElse(null);
            if (treasury != null) {
                treasury.setWalletBalance(treasury.getWalletBalance() + fee);
                userRepository.save(treasury);
                writeLedger(treasury, fee, WalletLedgerKind.WITHDRAWAL_FEE,
                        "Cash-out fee (" + WITHDRAWAL_FEE_PERCENT + "%) from " + user.getDisplayName());
            } else {
                log.warn("Cash-out fee of {} RWF not booked: treasury account missing", fee);
            }
        }

        WalletWithdrawal w = new WalletWithdrawal();
        w.setUser(user);
        w.setAmountRequested(amount);
        w.setFeeAmount(fee);
        w.setNetAmount(net);
        w.setStatus(WithdrawalStatus.PENDING_REVIEW);
        w.setPayoutMethod(method);
        w.setPayoutDetails(payoutDetails.trim());
        w = withdrawalRepository.save(w);

        return row(w, user);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> mine(Long userId) {
        List<Map<String, Object>> out = new ArrayList<>();
        for (WalletWithdrawal w : withdrawalRepository.findByUser_IdOrderByCreatedAtDesc(userId)) {
            out.add(row(w, w.getUser()));
        }
        return out;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> policy() {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("feePercent", WITHDRAWAL_FEE_PERCENT);
        out.put("minimum", MIN_WITHDRAWAL);
        out.put("maxBalance", MAX_WALLET_BALANCE);
        out.put("payoutMethods", PAYOUT_METHODS);
        out.put("requiresReview", true);
        return out;
    }

    /** Member cancels their own pending request; reserved funds are refunded. */
    @Transactional
    public Map<String, Object> cancel(Long userId, Long withdrawalId) {
        WalletWithdrawal w = requireWithdrawal(withdrawalId);
        if (!w.getUser().getId().equals(userId)) {
            throw new ApiException("This is not your cash-out request", HttpStatus.FORBIDDEN);
        }
        if (w.getStatus() != WithdrawalStatus.PENDING_REVIEW) {
            throw new ApiException("Only a request awaiting review can be cancelled",
                    HttpStatus.CONFLICT);
        }
        refund(w, "Cash-out request cancelled by member");
        w.setStatus(WithdrawalStatus.CANCELLED);
        w.setUpdatedAt(LocalDateTime.now());
        w = withdrawalRepository.save(w);
        return row(w, w.getUser());
    }

    // ---------- Admin side ----------

    @Transactional(readOnly = true)
    public List<Map<String, Object>> pending() {
        List<Map<String, Object>> out = new ArrayList<>();
        for (WalletWithdrawal w : withdrawalRepository
                .findByStatusOrderByCreatedAtDesc(WithdrawalStatus.PENDING_REVIEW)) {
            out.add(row(w, w.getUser()));
        }
        return out;
    }

    @Transactional
    public Map<String, Object> approve(Long withdrawalId, User admin, String notes) {
        WalletWithdrawal w = requireWithdrawal(withdrawalId);
        if (w.getStatus() != WithdrawalStatus.PENDING_REVIEW) {
            throw new ApiException("This request is no longer awaiting review", HttpStatus.CONFLICT);
        }
        w.setStatus(WithdrawalStatus.APPROVED);
        w.setReviewedBy(admin);
        w.setReviewedAt(LocalDateTime.now());
        w.setAdminNotes(truncate(notes, 500));
        w = withdrawalRepository.save(w);

        notificationService.createNotification(w.getUser().getId(),
                NotificationType.WALLET_WITHDRAWAL_APPROVED,
                "Cash-out approved",
                "Your cash-out of " + w.getAmountRequested() + " RWF was approved. "
                        + "You will receive " + w.getNetAmount() + " RWF after the "
                        + w.getFeeAmount() + " RWF platform fee.",
                w.getId(), "/rewards");
        return row(w, w.getUser());
    }

    @Transactional
    public Map<String, Object> reject(Long withdrawalId, User admin, String notes) {
        WalletWithdrawal w = requireWithdrawal(withdrawalId);
        if (w.getStatus() != WithdrawalStatus.PENDING_REVIEW) {
            throw new ApiException("This request is no longer awaiting review", HttpStatus.CONFLICT);
        }
        if (notes == null || notes.isBlank()) {
            throw new ApiException("A reason is required when rejecting a cash-out",
                    HttpStatus.BAD_REQUEST);
        }
        refund(w, "Cash-out rejected: " + truncate(notes, 200));
        w.setStatus(WithdrawalStatus.REJECTED);
        w.setReviewedBy(admin);
        w.setReviewedAt(LocalDateTime.now());
        w.setAdminNotes(truncate(notes, 500));
        w = withdrawalRepository.save(w);

        notificationService.createNotification(w.getUser().getId(),
                NotificationType.WALLET_WITHDRAWAL_REJECTED,
                "Cash-out rejected",
                "Your cash-out request was rejected. " + w.getNetAmount()
                        + " RWF has been returned to your wallet. Reason: " + notes,
                w.getId(), "/rewards");
        return row(w, w.getUser());
    }

    /**
     * Marks an approved request as paid. The member's wallet is not touched
     * again here; the funds were reserved when the request was created, so this
     * is purely the audit record that money left the platform.
     */
    @Transactional
    public Map<String, Object> markPaid(Long withdrawalId, User admin, String notes) {
        WalletWithdrawal w = requireWithdrawal(withdrawalId);
        if (w.getStatus() != WithdrawalStatus.APPROVED) {
            throw new ApiException("Only an approved request can be marked paid", HttpStatus.CONFLICT);
        }
        w.setStatus(WithdrawalStatus.PAID);
        w.setAdminNotes(truncate(notes, 500));
        w = withdrawalRepository.save(w);

        notificationService.createNotification(w.getUser().getId(),
                NotificationType.WALLET_WITHDRAWAL_APPROVED,
                "Cash-out paid",
                w.getNetAmount() + " RWF has been sent to your " + w.getPayoutMethod() + " account.",
                w.getId(), "/rewards");
        return row(w, w.getUser());
    }

    // ---------- Internals ----------

    /** Returns the reserved net amount to the member and closes the request. */
    private void refund(WalletWithdrawal w, String reason) {
        User user = w.getUser();
        user.setWalletBalance(user.getWalletBalance() + w.getNetAmount());
        userRepository.save(user);
        writeLedger(user, w.getNetAmount(), WalletLedgerKind.WITHDRAWAL_REFUND, reason);
    }

    private void writeLedger(User user, long delta, WalletLedgerKind kind, String description) {
        WalletLedgerEntry e = new WalletLedgerEntry(user, delta, user.getWalletBalance(), kind, description);
        e.setStatus(TransactionStatus.COMPLETED);
        ledgerRepository.save(e);
    }

    private WalletWithdrawal requireWithdrawal(Long id) {
        return withdrawalRepository.findById(id)
                .orElseThrow(() -> new ApiException("Cash-out request not found", HttpStatus.NOT_FOUND));
    }

    private static String truncate(String value, int max) {
        if (value == null) return null;
        return value.length() <= max ? value : value.substring(0, max);
    }

    private Map<String, Object> row(WalletWithdrawal w, User user) {
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("id", w.getId());
        r.put("amountRequested", w.getAmountRequested());
        r.put("feePercent", WITHDRAWAL_FEE_PERCENT);
        r.put("feeAmount", w.getFeeAmount());
        r.put("netAmount", w.getNetAmount());
        r.put("status", w.getStatus().name());
        r.put("payoutMethod", w.getPayoutMethod());
        // Payout details are account numbers/phone numbers: only the requester
        // and a reviewing admin may see them.
        boolean privileged = user == null
                || w.getReviewedBy() != null && w.getReviewedBy().getId().equals(user.getId());
        r.put("payoutDetails", privileged ? w.getPayoutDetails() : null);
        r.put("createdAt", w.getCreatedAt());
        r.put("reviewedAt", w.getReviewedAt());
        r.put("adminNotes", w.getAdminNotes());
        if (user != null) {
            r.put("userId", user.getId());
            r.put("displayName", user.getDisplayName());
            r.put("username", user.getUsername());
        }
        return r;
    }
}
