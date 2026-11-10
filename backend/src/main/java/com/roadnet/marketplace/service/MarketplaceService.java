package com.roadnet.marketplace.service;

import com.roadnet.exception.ApiException;
import com.roadnet.marketplace.model.Experience;
import com.roadnet.marketplace.model.ExperienceRedemption;
import com.roadnet.marketplace.model.MarketplaceCategory;
import com.roadnet.marketplace.repository.ExperienceRedemptionRepository;
import com.roadnet.marketplace.repository.ExperienceRepository;
import com.roadnet.model.User;
import com.roadnet.model.enums.TransactionStatus;
import com.roadnet.repository.UserRepository;
import com.roadnet.repository.provider.ProviderProfileRepository;
import com.roadnet.rewards.model.WalletLedgerEntry;
import com.roadnet.rewards.model.WalletLedgerKind;
import com.roadnet.rewards.repository.WalletLedgerEntryRepository;
import com.roadnet.rewards.service.RewardsCoreService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

/**
 * Road Marketplace (ROAD-NET-STRATEGY-DOC §8) — local businesses list experiences;
 * users redeem Road Wallet value against them, generating a voucher.
 */
@Service("roadMarketplaceService")
public class MarketplaceService {

    private final ExperienceRepository experienceRepository;
    private final ExperienceRedemptionRepository redemptionRepository;
    private final UserRepository userRepository;
    private final WalletLedgerEntryRepository ledgerRepository;
    private final ProviderProfileRepository profileRepository;
    private final RewardsCoreService core;

    public MarketplaceService(ExperienceRepository experienceRepository,
                              ExperienceRedemptionRepository redemptionRepository,
                              UserRepository userRepository,
                              WalletLedgerEntryRepository ledgerRepository,
                              ProviderProfileRepository profileRepository,
                              RewardsCoreService core) {
        this.experienceRepository = experienceRepository;
        this.redemptionRepository = redemptionRepository;
        this.userRepository = userRepository;
        this.ledgerRepository = ledgerRepository;
        this.profileRepository = profileRepository;
        this.core = core;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> list(MarketplaceCategory category, String city) {
        List<Experience> experiences;
        if (category != null && city != null && !city.isBlank()) {
            experiences = experienceRepository.findByActiveTrueAndCategoryAndCityIgnoreCaseOrderByCreatedAtDesc(category, city);
        } else if (category != null) {
            experiences = experienceRepository.findByActiveTrueAndCategoryOrderByCreatedAtDesc(category);
        } else if (city != null && !city.isBlank()) {
            experiences = experienceRepository.findByActiveTrueAndCityIgnoreCaseOrderByCreatedAtDesc(city);
        } else {
            experiences = experienceRepository.findByActiveTrueOrderByCreatedAtDesc();
        }
        List<Map<String, Object>> rows = new ArrayList<>();
        for (Experience e : experiences) {
            rows.add(row(e));
        }
        return rows;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> detail(Long experienceId) {
        Experience e = experienceRepository.findById(experienceId)
                .filter(Experience::isActive)
                .orElseThrow(() -> new ApiException("Experience not found", HttpStatus.NOT_FOUND));
        return row(e);
    }

    private Map<String, Object> row(Experience e) {
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("id", e.getId());
        r.put("category", e.getCategory().name());
        r.put("categoryLabel", e.getCategory().getLabel());
        r.put("title", e.getTitle());
        r.put("description", e.getDescription());
        r.put("city", e.getCity());
        r.put("address", e.getAddress());
        r.put("priceRwf", e.getPriceRwf());
        r.put("capacity", e.getCapacity());
        r.put("redeemedCount", redemptionRepository.countByExperience_Id(e.getId()));
        r.put("partner", userRepository.findById(e.getProviderUserId())
                .map(User::getDisplayName).orElse("Road.rw partner"));
        return r;
    }

    @Transactional
    public Map<String, Object> redeem(Long userId, Long experienceId) {
        User user = requireUser(userId);
        Experience e = experienceRepository.findById(experienceId)
                .filter(Experience::isActive)
                .orElseThrow(() -> new ApiException("Experience not found", HttpStatus.NOT_FOUND));
        if (redemptionRepository.existsByUser_IdAndExperience_Id(userId, experienceId)) {
            throw new ApiException("You already have a voucher for this experience", HttpStatus.CONFLICT);
        }
        long redeemed = redemptionRepository.countByExperience_Id(experienceId);
        if (redeemed >= e.getCapacity()) {
            throw new ApiException("This offer is fully redeemed", HttpStatus.CONFLICT);
        }
        long price = e.getPriceRwf();
        if (price > 0) {
            if (user.getWalletBalance() < price) {
                throw new ApiException("Insufficient wallet balance (" + user.getWalletBalance()
                        + " RWF) to redeem '" + e.getTitle() + "' (" + price + " RWF).", HttpStatus.BAD_REQUEST);
            }
            user.setWalletBalance(user.getWalletBalance() - price);
            userRepository.save(user);
            WalletLedgerEntry debit = new WalletLedgerEntry(user, -price, user.getWalletBalance(),
                    WalletLedgerKind.REDEMPTION, "Marketplace redemption: " + e.getTitle());
            debit.setStatus(TransactionStatus.COMPLETED);
            ledgerRepository.save(debit);
            core.recomputeBadges(userId);
        }
        ExperienceRedemption red = new ExperienceRedemption();
        red.setUser(user);
        red.setExperience(e);
        red.setAmountPaid(price);
        red.setVoucherCode(freshVoucher());
        ExperienceRedemption saved = redemptionRepository.save(red);

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("redemptionId", saved.getId());
        out.put("voucherCode", saved.getVoucherCode());
        out.put("experience", e.getTitle());
        out.put("city", e.getCity());
        out.put("category", e.getCategory().name());
        out.put("amountPaid", saved.getAmountPaid());
        out.put("balance", user.getWalletBalance());
        return out;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> myVouchers(Long userId) {
        List<Map<String, Object>> rows = new ArrayList<>();
        for (ExperienceRedemption r : redemptionRepository.findByUser_IdOrderByCreatedAtDesc(userId)) {
            Experience e = r.getExperience();
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("redemptionId", r.getId());
            m.put("voucherCode", r.getVoucherCode());
            m.put("title", e.getTitle());
            m.put("category", e.getCategory().name());
            m.put("city", e.getCity());
            m.put("amountPaid", r.getAmountPaid());
            m.put("status", r.getStatus().name());
            m.put("createdAt", r.getCreatedAt());
            rows.add(m);
        }
        return rows;
    }

    @Transactional
    public Map<String, Object> providerCreate(Long providerUserId, Map<String, Object> body) {
        requireProvider(providerUserId);
        Experience e = new Experience();
        e.setProviderUserId(providerUserId);
        e.setTitle(require(body.get("title"), "title"));
        e.setCity(require(body.get("city"), "city"));
        e.setAddress(body.get("address") == null ? null : String.valueOf(body.get("address")));
        e.setDescription(body.get("description") == null ? null : String.valueOf(body.get("description")));
        e.setPriceRwf(Long.parseLong(String.valueOf(body.getOrDefault("priceRwf", 0L))));
        e.setCapacity(Integer.parseInt(String.valueOf(body.getOrDefault("capacity", 10))));
        try {
            e.setCategory(MarketplaceCategory.valueOf(String.valueOf(body.get("category")).toUpperCase()));
        } catch (Exception ex) {
            throw new ApiException("Invalid category", HttpStatus.BAD_REQUEST);
        }
        Experience saved = experienceRepository.save(e);
        return row(saved);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> providerList(Long providerUserId) {
        List<Map<String, Object>> rows = new ArrayList<>();
        for (Experience e : experienceRepository.findByProviderUserIdOrderByCreatedAtDesc(providerUserId)) {
            rows.add(row(e));
        }
        return rows;
    }

    private void requireProvider(Long userId) {
        if (profileRepository.findByUserId(userId).isEmpty()) {
            throw new ApiException("Only Road.rw providers can create marketplace experiences",
                    HttpStatus.FORBIDDEN);
        }
    }

    private String require(Object v, String field) {
        if (v == null || String.valueOf(v).isBlank()) {
            throw new ApiException(field + " is required", HttpStatus.BAD_REQUEST);
        }
        return String.valueOf(v);
    }

    private String freshVoucher() {
        String chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
        StringBuilder sb = new StringBuilder("RD-");
        for (int i = 0; i < 8; i++) {
            sb.append(chars.charAt(ThreadLocalRandom.current().nextInt(chars.length())));
        }
        return sb.toString();
    }

    private User requireUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
    }
}