package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.model.enums.Role;
import com.roadnet.repository.UserRepository;
import com.roadnet.rewards.model.WalletLedgerEntry;
import com.roadnet.rewards.model.WalletLedgerKind;
import com.roadnet.rewards.repository.WalletLedgerEntryRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.Year;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@Service
public class PhotoPrivacyService {

    private static final long DEFAULT_FEE_RWF = 2_000L;

    private final UserRepository userRepository;
    private final WalletLedgerEntryRepository walletLedgerEntryRepository;
    private final SiteSettingsService siteSettingsService;

    public PhotoPrivacyService(UserRepository userRepository,
                               WalletLedgerEntryRepository walletLedgerEntryRepository,
                               SiteSettingsService siteSettingsService) {
        this.userRepository = userRepository;
        this.walletLedgerEntryRepository = walletLedgerEntryRepository;
        this.siteSettingsService = siteSettingsService;
    }

    public long feeRwf() {
        Object configured = siteSettingsService.getPublicValues().get("photo_hide_fee");
        if (configured instanceof Number number && number.longValue() > 0) {
            return number.longValue();
        }
        return DEFAULT_FEE_RWF;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> status(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
        return statusFor(user);
    }

    /**
     * Settles the photo-privacy fee from the member's Road Wallet.
     *
     * <p>Wallet money is real stored value, so the debit is atomic, never
     * negative, and written to the existing ledger. Photos become hidden only
     * after this succeeds; an unpaid request leaves them visible.</p>
     */
    @Transactional
    public Map<String, Object> payWithWallet(Long userId) {
        User user = userRepository.findByIdForUpdate(userId)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
        if (user.shouldHidePhotos()) {
            return statusFor(user);
        }

        long fee = feeRwf();
        if (user.getWalletBalance() < fee) {
            Map<String, Object> error = new LinkedHashMap<>();
            error.put("message", "Your Road Wallet balance is too low for photo privacy.");
            error.put("required", fee);
            error.put("balance", user.getWalletBalance());
            throw new ApiException("Insufficient Road Wallet balance. Top up at least "
                    + Math.max(0, fee - user.getWalletBalance()) + " RWF.", HttpStatus.PAYMENT_REQUIRED);
        }

        long newBalance = user.getWalletBalance() - fee;
        user.setWalletBalance(newBalance);
        user.setPhotoHidden(true);
        user.setPhotoHiddenPaid(true);
        user.setPhotoHiddenPaidAt(LocalDateTime.now());
        user.setPhotoHiddenFeeRwf(fee);
        String ref = "PP-" + Year.now().getValue() + "-" + user.getId() + "-"
                + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        user.setPhotoHiddenPaymentRef(ref);
        User saved = userRepository.save(user);

        walletLedgerEntryRepository.save(new WalletLedgerEntry(saved, -fee, newBalance,
                WalletLedgerKind.PRIVACY_FEE,
                "Photo privacy fee (" + ref + ")"));
        return statusFor(saved);
    }

    @Transactional
    public Map<String, Object> setHidden(Long userId, boolean hidden) {
        User user = userRepository.findByIdForUpdate(userId)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
        if (hidden && !user.isPhotoHiddenPaid()) {
            throw new ApiException("Photo privacy requires the configured fee of "
                    + feeRwf() + " RWF before photos can be hidden.", HttpStatus.PAYMENT_REQUIRED);
        }
        user.setPhotoHidden(hidden);
        return statusFor(userRepository.save(user));
    }

    /** The member, a Super Admin, or a viewer without a target filter sees the images. */
    public boolean canViewPhotos(User viewer, User owner) {
        if (owner == null) {
            return false;
        }
        if (!owner.shouldHidePhotos()) {
            return true;
        }
        if (viewer == null) {
            return false;
        }
        return viewer.getId().equals(owner.getId()) || viewer.getRole() == Role.SUPER_ADMIN;
    }

    public String profileImageFor(User viewer, User owner) {
        return canViewPhotos(viewer, owner) ? owner.getProfileImage() : null;
    }

    public String backgroundImageFor(User viewer, User owner) {
        return canViewPhotos(viewer, owner) ? owner.getBackgroundImage() : null;
    }

    private Map<String, Object> statusFor(User user) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("photoHidden", user.isPhotoHidden());
        result.put("photoHiddenPaid", user.isPhotoHiddenPaid());
        result.put("active", user.shouldHidePhotos());
        result.put("photoHiddenPaidAt", user.getPhotoHiddenPaidAt());
        result.put("paymentReference", user.getPhotoHiddenPaymentRef());
        result.put("feeRwf", feeRwf());
        result.put("walletBalance", user.getWalletBalance());
        result.put("currency", "RWF");
        return result;
    }
}
