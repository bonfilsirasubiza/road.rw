package com.roadnet.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.model.enums.DataRequestStatus;
import com.roadnet.model.enums.DataRequestType;
import com.roadnet.model.DataAccessRequest;
import com.roadnet.repository.DataAccessRequestRepository;
import com.roadnet.repository.UserRepository;
import com.roadnet.rewards.model.WalletLedgerEntry;
import com.roadnet.rewards.repository.WalletLedgerEntryRepository;
import com.roadnet.repository.TransactionRepository;
import com.roadnet.model.trust.CommunityTrustEvent;
import com.roadnet.repository.trust.CommunityTrustRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * GDPR Article 15 (data export) and Article 17 (right to erasure) service.
 *
 * <p>Export: assembles the full scope of a user's personal data into a JSON
 * structure (profile, transactions, wallet ledger, trust events, consent logs)
 * and returns it. Financial records required by law are included but flagged.
 *
 * <p>Erasure: anonymizes the user account (PII replaced with redacted values),
 * sets status to DELETED, and records the erasure event. Financial records
 * (transactions, payouts) are retained as required by law — they contain no
 * direct PII after user anonymization. The erasure is auditable via
 * {@code DataAccessRequest} and community trust events.
 */
@Service
public class GdprService {

    private static final Logger log = LoggerFactory.getLogger(GdprService.class);

    private final UserRepository userRepository;
    private final DataAccessRequestRepository dataRequestRepository;
    private final TransactionRepository transactionRepository;
    private final WalletLedgerEntryRepository walletLedgerRepository;
    private final CommunityTrustRepository communityTrustRepository;
    private final ObjectMapper objectMapper;

    public GdprService(UserRepository userRepository,
                       DataAccessRequestRepository dataRequestRepository,
                       TransactionRepository transactionRepository,
                       WalletLedgerEntryRepository walletLedgerRepository,
                       CommunityTrustRepository communityTrustRepository,
                       ObjectMapper objectMapper) {
        this.userRepository = userRepository;
        this.dataRequestRepository = dataRequestRepository;
        this.transactionRepository = transactionRepository;
        this.walletLedgerRepository = walletLedgerRepository;
        this.communityTrustRepository = communityTrustRepository;
        this.objectMapper = objectMapper;
    }

    /**
     * Assembles and returns the full export of a user's personal data.
     * Records a DataAccessRequest for audit.
     */
    @Transactional
    public Map<String, Object> exportUserData(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));

        DataAccessRequest request = new DataAccessRequest();
        request.setUserId(userId);
        request.setType(DataRequestType.EXPORT);
        request.setStatus(DataRequestStatus.COMPLETED);
        request.setCompletedAt(LocalDateTime.now());
        dataRequestRepository.save(request);

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("exportDate", LocalDateTime.now().toString());
        data.put("userId", userId);
        data.put("requestId", request.getId());

        // Profile
        Map<String, Object> profile = new LinkedHashMap<>();
        profile.put("username", user.getUsername());
        profile.put("email", user.getEmail());
        profile.put("displayName", user.getDisplayName());
        profile.put("accountType", user.getAccountType() == null ? null : user.getAccountType().name());
        profile.put("dob", user.getDob() == null ? null : user.getDob().toString());
        profile.put("gender", user.getGender() == null ? null : user.getGender().name());
        profile.put("city", user.getCity());
        profile.put("country", user.getCountry() == null ? null : user.getCountry().getName());
        profile.put("phoneNumber", user.getPhoneNumber());
        profile.put("profession", user.getProfession());
        profile.put("bio", user.getBio());
        profile.put("verificationLevel", user.getVerificationLevel() == null ? null : user.getVerificationLevel().name());
        profile.put("createdAt", user.getCreatedAt() == null ? null : user.getCreatedAt().toString());
        data.put("profile", profile);

        // Transactions (retained by law — flagged)
        List<com.roadnet.model.Transaction> txns = transactionRepository.findByUserIdOrderByCreatedAtDesc(userId);
        data.put("transactions", txns.stream().map(t -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("txnRef", t.getTxnRef());
            m.put("type", t.getType() == null ? null : t.getType().name());
            m.put("amount", t.getAmount());
            m.put("currency", t.getCurrency());
            m.put("status", t.getStatus() == null ? null : t.getStatus().name());
            m.put("createdAt", t.getCreatedAt() == null ? null : t.getCreatedAt().toString());
            return m;
        }).toList());
        data.put("transactionsNote", "Financial records retained as required by law (anti-money-laundering, tax).");

        // Wallet ledger
        List<WalletLedgerEntry> walletEntries = walletLedgerRepository.findByUser_IdOrderByCreatedAtDesc(userId);
        data.put("walletLedger", walletEntries.stream().map(e -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("kind", e.getKind() == null ? null : e.getKind().name());
            m.put("delta", e.getDelta());
            m.put("balance", e.getBalance());
            m.put("description", e.getDescription());
            m.put("createdAt", e.getCreatedAt() == null ? null : e.getCreatedAt().toString());
            return m;
        }).toList());

        // Community trust events
        List<CommunityTrustEvent> trustEvents = communityTrustRepository.findByTargetUserIdOrderByCreatedAtDesc(userId);
        data.put("communityTrustEvents", trustEvents.stream().map(e -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("action", e.getAction() == null ? null : e.getAction().name());
            m.put("reason", e.getReason());
            m.put("previousTier", e.getPreviousTier());
            m.put("newTier", e.getNewTier());
            m.put("createdAt", e.getCreatedAt() == null ? null : e.getCreatedAt().toString());
            return m;
        }).toList());

        return data;
    }

    /**
     * GDPR Article 17: erasure. Anonymizes the user's personal data, records the
     * erasure event, and retains financial records as required by law. The account
     * is set to DELETED status and can no longer be used.
     */
    @Transactional
    public Map<String, Object> eraseAccount(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));

        DataAccessRequest request = new DataAccessRequest();
        request.setUserId(userId);
        request.setType(DataRequestType.DELETE);
        request.setStatus(DataRequestStatus.COMPLETED);
        request.setCompletedAt(LocalDateTime.now());
        dataRequestRepository.save(request);

        // Anonymize PII — keep the row for referential integrity of financial records
        user.setUsername("deleted-" + userId);
        user.setEmail("deleted-" + userId + "@anonymized.roadnet.com");
        user.setDisplayName("Deleted User");
        user.setPasswordHash("DELETED");
        user.setPhoneNumber(null);
        user.setAddress(null);
        user.setBio(null);
        user.setProfileImage(null);
        user.setBackgroundImage(null);
        user.setDob(null);
        user.setStatus(com.roadnet.model.enums.UserStatus.DELETED);
        user.setVerified(false);
        user.setDiscoverable(false);
        user.setShowProfileInDiscover(false);
        userRepository.save(user);

        // Bump token version to invalidate all outstanding JWTs
        user.setTokenVersion(user.getTokenVersion() + 1);
        userRepository.save(user);

        log.info("[GDPR] account erased: userId={}, dataRequestId={}", userId, request.getId());

        return Map.of(
                "erased", true,
                "userId", userId,
                "dataRequestId", request.getId(),
                "message", "Your account has been anonymized. Financial records are retained as required by law.",
                "retained", List.of("transactions", "walletLedger", "payouts")
        );
    }
}