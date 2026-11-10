package com.roadnet.service.wallet;

import com.roadnet.model.User;
import com.roadnet.model.wallet.Wallet;
import com.roadnet.model.wallet.WalletTransaction;
import com.roadnet.repository.UserRepository;
import com.roadnet.repository.wallet.WalletRepository;
import com.roadnet.repository.wallet.WalletTransactionRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service("walletsService")
public class WalletService {
    private final WalletRepository walletRepository;
    private final WalletTransactionRepository walletTransactionRepository;
    private final UserRepository userRepository;

    public WalletService(WalletRepository walletRepository,
                         WalletTransactionRepository walletTransactionRepository,
                         UserRepository userRepository) {
        this.walletRepository = walletRepository;
        this.walletTransactionRepository = walletTransactionRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public Wallet ensureWallet(Long userId) {
        return walletRepository.findByUserId(userId).orElseGet(() -> {
            User user = userRepository.findById(userId).orElseThrow();
            Wallet w = new Wallet();
            w.setUser(user);
            w.setBalanceMinor(0L);
            w.setPointsBalance(0L);
            w.setHoldMinor(0L);
            return walletRepository.save(w);
        });
    }

    @Transactional
    public Wallet getWallet(Long userId) {
        return ensureWallet(userId);
    }

    @Transactional
    public Page<WalletTransaction> history(Long userId, Pageable pageable) {
        return walletTransactionRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable);
    }

    @Transactional
    public WalletTransaction credit(Long userId, long amountMinor, String type, String description, String idempotencyKey, String referenceType, Long referenceId) {
        if (amountMinor <= 0) throw new IllegalArgumentException("amount must be positive");
        String idem = (idempotencyKey != null && !idempotencyKey.isBlank()) ? idempotencyKey : UUID.randomUUID().toString();
        var existing = walletTransactionRepository.findByIdempotencyKey(idem);
        if (existing.isPresent()) {
            return existing.get();
        }
        Wallet wallet = walletRepository.findByUserIdForUpdate(userId)
                .orElseGet(() -> ensureWallet(userId));
        wallet.setBalanceMinor(wallet.getBalanceMinor() + amountMinor);
        walletRepository.save(wallet);
        WalletTransaction tx = new WalletTransaction();
        tx.setWallet(wallet);
        tx.setUser(wallet.getUser());
        tx.setType(type);
        tx.setDirection("CREDIT");
        tx.setAmountMinor(amountMinor);
        tx.setCurrency("RWF");
        tx.setBalanceAfterMinor(wallet.getBalanceMinor());
        tx.setReferenceType(referenceType);
        tx.setReferenceId(referenceId);
        tx.setIdempotencyKey(idem);
        tx.setStatus("COMPLETED");
        tx.setDescription(description);
        return walletTransactionRepository.save(tx);
    }

    @Transactional
    public WalletTransaction debit(Long userId, long amountMinor, String type, String description, String idempotencyKey, String referenceType, Long referenceId) {
        if (amountMinor <= 0) throw new IllegalArgumentException("amount must be positive");
        String idem = (idempotencyKey != null && !idempotencyKey.isBlank()) ? idempotencyKey : UUID.randomUUID().toString();
        var existing = walletTransactionRepository.findByIdempotencyKey(idem);
        if (existing.isPresent()) {
            return existing.get();
        }
        Wallet wallet = walletRepository.findByUserIdForUpdate(userId)
                .orElseGet(() -> ensureWallet(userId));
        if (wallet.getBalanceMinor() == null || wallet.getBalanceMinor() < amountMinor) {
            throw new IllegalStateException("insufficient_balance");
        }
        wallet.setBalanceMinor(wallet.getBalanceMinor() - amountMinor);
        walletRepository.save(wallet);
        WalletTransaction tx = new WalletTransaction();
        tx.setWallet(wallet);
        tx.setUser(wallet.getUser());
        tx.setType(type);
        tx.setDirection("DEBIT");
        tx.setAmountMinor(amountMinor);
        tx.setCurrency("RWF");
        tx.setBalanceAfterMinor(wallet.getBalanceMinor());
        tx.setReferenceType(referenceType);
        tx.setReferenceId(referenceId);
        tx.setIdempotencyKey(idem);
        tx.setStatus("COMPLETED");
        tx.setDescription(description);
        return walletTransactionRepository.save(tx);
    }
}
