package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.model.VerificationAttempt;
import com.roadnet.model.VerificationDocumentRegistry;
import com.roadnet.model.VerificationRecord;
import com.roadnet.model.enums.VerificationLevel;
import com.roadnet.model.enums.VerificationRequestStatus;
import com.roadnet.repository.UserRepository;
import com.roadnet.repository.VerificationAttemptRepository;
import com.roadnet.repository.VerificationDocumentRegistryRepository;
import com.roadnet.repository.VerificationRecordRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class VerificationService {

    public static final int MAX_VERIFICATION_ATTEMPTS = 5;
    public static final long LOCKOUT_WINDOW_HOURS = 24;

    private final VerificationRecordRepository recordRepository;
    private final VerificationAttemptRepository attemptRepository;
    private final VerificationDocumentRegistryRepository documentRegistryRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;

    public VerificationService(VerificationRecordRepository recordRepository,
                               VerificationAttemptRepository attemptRepository,
                               VerificationDocumentRegistryRepository documentRegistryRepository,
                               UserRepository userRepository,
                               AuditService auditService) {
        this.recordRepository = recordRepository;
        this.attemptRepository = attemptRepository;
        this.documentRegistryRepository = documentRegistryRepository;
        this.userRepository = userRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listVerifications(String channel, String status) {
        VerificationLevel ch = parseChannel(channel);
        VerificationRequestStatus st = parseStatus(status);
        List<VerificationRecord> records;
        if (st != null && ch != null) {
            records = recordRepository.findByChannelAndStatusOrderByCreatedAtAsc(ch, st);
        } else if (st != null) {
            records = recordRepository.findByStatusOrderByCreatedAtAsc(st);
        } else if (ch != null) {
            records = recordRepository.findByChannelOrderByCreatedAtAsc(ch);
        } else {
            records = recordRepository.findAllByOrderByCreatedAtDesc();
        }

        List<Map<String, Object>> result = new ArrayList<>();
        for (VerificationRecord r : records) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", r.getId());
            row.put("userId", r.getUserId());
            row.put("channel", r.getChannel().name());
            row.put("status", r.getStatus().name());
            row.put("evidenceRef", r.getEvidenceRef());
            row.put("createdAt", r.getCreatedAt());
            row.put("reviewedAt", r.getReviewedAt());
            userRepository.findById(r.getUserId()).ifPresent(u -> {
                row.put("email", u.getEmail());
                row.put("displayName", u.getDisplayName());
                row.put("verified", u.isVerified());
                row.put("verificationLevel", u.getVerificationLevel().name());
            });
            result.add(row);
        }
        return result;
    }

    /**
     * Attempts identity verification for a member.
     *
     * <p>Enforces a 5-attempt lockout per 24-hour window and rejects duplicate
     * document numbers (same number already used by another user). When OCR is
     * unavailable the result is {@link VerificationRequestStatus#MANUAL_REVIEW}
     * with a friendly message — the member is never permanently blocked.
     *
     * @return a map with {@code status}, {@code lockedOut}, {@code attemptsRemaining},
     *         {@code duplicate}, {@code message}, and optionally {@code reference}
     */
    @Transactional
    public Map<String, Object> attemptIdentityVerification(Long userId, String idNumberHash, String idNumberLast4, String channel) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("channel", channel);

        // 1. Lockout check: 5 attempts in the last 24h window.
        LocalDateTime windowStart = LocalDateTime.now().minusHours(LOCKOUT_WINDOW_HOURS);
        long recentAttempts = attemptRepository.countByUserIdSince(userId, windowStart);
        int attemptsRemaining = Math.max(0, MAX_VERIFICATION_ATTEMPTS - (int) recentAttempts);
        result.put("attemptsRemaining", attemptsRemaining);

        if (recentAttempts >= MAX_VERIFICATION_ATTEMPTS) {
            result.put("status", VerificationRequestStatus.REJECTED.name());
            result.put("lockedOut", true);
            result.put("message", "Too many verification attempts. Please try again in 24 hours.");
            recordAttempt(userId, idNumberHash, idNumberLast4, channel, VerificationRequestStatus.REJECTED, "lockout");
            auditService.record(userId, "VERIFICATION_LOCKOUT", "VERIFICATION_ATTEMPT", String.valueOf(userId),
                    Map.of(), Map.of("reason", "lockout"), null);
            return result;
        }

        // 2. Duplicate document check: same number used by another user.
        Optional<VerificationDocumentRegistry> existing = documentRegistryRepository.findByIdNumberHashAndChannel(idNumberHash, channel);
        if (existing.isPresent() && !existing.get().getFirstUserId().equals(userId)) {
            result.put("status", VerificationRequestStatus.REJECTED.name());
            result.put("duplicate", true);
            result.put("message", "This document number is already registered to another account.");
            recordAttempt(userId, idNumberHash, idNumberLast4, channel, VerificationRequestStatus.REJECTED, "duplicate_document");
            return result;
        }

        // 3. OCR unavailable → manual review. Never fabricate a pass.
        result.put("status", VerificationRequestStatus.MANUAL_REVIEW.name());
        result.put("lockedOut", false);
        result.put("duplicate", false);
        result.put("message", "Your document has been received and is queued for manual review. We will notify you of the outcome.");
        result.put("reference", "VER-" + userId + "-" + System.currentTimeMillis());

        // Register the document so future duplicates are caught.
        documentRegistryRepository.findByIdNumberHashAndChannel(idNumberHash, channel)
                .ifPresentOrElse(
                        reg -> { /* already registered */ },
                        () -> {
                            VerificationDocumentRegistry reg = new VerificationDocumentRegistry();
                            reg.setIdNumberHash(idNumberHash);
                            reg.setChannel(channel);
                            reg.setFirstUserId(userId);
                            documentRegistryRepository.save(reg);
                        });

        recordAttempt(userId, idNumberHash, idNumberLast4, channel, VerificationRequestStatus.MANUAL_REVIEW, "ocr_unavailable");
        auditService.record(userId, "VERIFICATION_MANUAL_REVIEW", "VERIFICATION_ATTEMPT", String.valueOf(userId),
                Map.of(), Map.of("status", "MANUAL_REVIEW"), null);
        return result;
    }

    private void recordAttempt(Long userId, String idNumberHash, String idNumberLast4, String channel,
                               VerificationRequestStatus status, String reason) {
        VerificationAttempt a = new VerificationAttempt();
        a.setUserId(userId);
        a.setChannel(channel);
        a.setIdNumberHash(idNumberHash);
        a.setIdNumberLast4(idNumberLast4);
        a.setStatus(status);
        a.setReason(reason);
        attemptRepository.save(a);
    }

    @Transactional
    public Map<String, String> review(Long adminUserId, Long recordId, boolean approve, String ip) {
        VerificationRecord r = recordRepository.findById(recordId)
                .orElseThrow(() -> new ApiException("Verification record not found: " + recordId, HttpStatus.NOT_FOUND));

        VerificationRequestStatus before = r.getStatus();
        r.setStatus(approve ? VerificationRequestStatus.APPROVED : VerificationRequestStatus.REJECTED);
        r.setReviewedByAdminId(adminUserId);
        r.setReviewedAt(LocalDateTime.now());
        recordRepository.save(r);

        User u = userRepository.findById(r.getUserId()).orElse(null);
        if (approve && u != null) {
            u.setVerified(true);
            VerificationLevel ch = r.getChannel();
            int currentIdx = LEVEL_ORDER.indexOf(u.getVerificationLevel());
            int requestedIdx = LEVEL_ORDER.indexOf(ch);
            if (requestedIdx > currentIdx) {
                u.setVerificationLevel(ch);
            }
            userRepository.save(u);
        }

        auditService.record(adminUserId, "VERIFICATION_" + (approve ? "APPROVE" : "REJECT"),
                "VERIFICATION_RECORD", String.valueOf(recordId),
                Map.of("status", before.name(), "channel", r.getChannel().name()),
                Map.of("status", r.getStatus().name()), ip);
        return Map.of("action", approve ? "APPROVED" : "REJECTED", "status", r.getStatus().name());
    }

    private VerificationLevel parseChannel(String channel) {
        if (channel == null || channel.isBlank()) return null;
        try {
            return VerificationLevel.valueOf(channel.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new ApiException("Invalid verification channel: " + channel, HttpStatus.BAD_REQUEST);
        }
    }

    private VerificationRequestStatus parseStatus(String status) {
        if (status == null || status.isBlank()) return null;
        try {
            return VerificationRequestStatus.valueOf(status.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new ApiException("Invalid verification status: " + status, HttpStatus.BAD_REQUEST);
        }
    }

    private static final List<VerificationLevel> LEVEL_ORDER =
            List.of(VerificationLevel.EMAIL, VerificationLevel.PHONE, VerificationLevel.ID);
}
