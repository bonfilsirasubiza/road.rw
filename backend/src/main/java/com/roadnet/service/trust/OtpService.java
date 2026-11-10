package com.roadnet.service.trust;

import com.roadnet.exception.ApiException;
import com.roadnet.exception.ErrorCodes;
import com.roadnet.model.OtpRecord;
import com.roadnet.model.enums.OtpPurpose;
import com.roadnet.model.enums.OtpStatus;
import com.roadnet.repository.OtpRecordRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.List;

/**
 * Secure one-time passcode infrastructure.
 *
 * <ul>
 *   <li>Codes are generated with a cryptographically strong RNG.</li>
 *   <li>Only a salted SHA-256 hash is persisted — clear-text codes never touch
 *       the database or logs.</li>
 *   <li>Codes expire after a per-purpose TTL and are single use.</li>
 *   <li>Attempt counts are bounded ({@code roadnet.otp.max-attempts}); the
 *       record is frozen after the limit is reached.</li>
 *   <li>A resend cooldown prevents OTP-bombing a target address.</li>
 *   <li>A periodic sweep expires orphaned PENDING records.</li>
 * </ul>
 *
 * <p>The raw code is returned by {@link #issue} so the caller can deliver it
 * over email / SMS / WhatsApp. It is never stored or logged.
 */
@Service
public class OtpService {

    private static final Logger log = LoggerFactory.getLogger(OtpService.class);
    private static final SecureRandom RANDOM = new SecureRandom();

    private final OtpRecordRepository repository;

    private final int emailTtlMinutes;
    private final int phoneTtlMinutes;
    private final int resetTtlMinutes;
    private final int maxAttempts;
    private final long resendCooldownSeconds;
    private final int codeLength;

    public OtpService(OtpRecordRepository repository,
                      @org.springframework.beans.factory.annotation.Value("${roadnet.otp.email-ttl-minutes:15}") int emailTtlMinutes,
                      @org.springframework.beans.factory.annotation.Value("${roadnet.otp.phone-ttl-minutes:10}") int phoneTtlMinutes,
                      @org.springframework.beans.factory.annotation.Value("${roadnet.otp.reset-ttl-minutes:30}") int resetTtlMinutes,
                      @org.springframework.beans.factory.annotation.Value("${roadnet.otp.max-attempts:5}") int maxAttempts,
                      @org.springframework.beans.factory.annotation.Value("${roadnet.otp.resend-cooldown-seconds:60}") long resendCooldownSeconds,
                      @org.springframework.beans.factory.annotation.Value("${roadnet.otp.code-length:6}") int codeLength) {
        this.repository = repository;
        this.emailTtlMinutes = emailTtlMinutes;
        this.phoneTtlMinutes = phoneTtlMinutes;
        this.resetTtlMinutes = resetTtlMinutes;
        this.maxAttempts = maxAttempts;
        this.resendCooldownSeconds = resendCooldownSeconds;
        this.codeLength = codeLength;
    }

    /**
     * Issues a fresh code for the given user/purpose/channel/target.
     *
     * @return the raw code (or token) to deliver to the user — never stored.
     */
    @Transactional
    public String issue(Long userId, OtpPurpose purpose, String channel, String target) {
        String normalizedTarget = target.trim().toLowerCase();
        List<OtpRecord> existing = repository
                .findByUserIdAndPurposeAndChannelAndTargetOrderByCreatedAtDesc(userId, purpose, channel, normalizedTarget);
        if (!existing.isEmpty()) {
            OtpRecord latest = existing.get(0);
            if (latest.getStatus() == OtpStatus.PENDING) {
                if (latest.getExpiresAt().isAfter(LocalDateTime.now())) {
                    LocalDateTime resendAt = latest.getResendAt();
                    if (resendAt != null && resendAt.isAfter(LocalDateTime.now())) {
                        long seconds = Math.max(1, Duration.between(LocalDateTime.now(), resendAt).getSeconds());
                        // retryAfter lets the client run its own countdown instead of
                        // guessing from the message text.
                        throw new ApiException("Please wait " + seconds + "s before requesting a new code",
                                HttpStatus.TOO_MANY_REQUESTS, ErrorCodes.RETRY_AFTER,
                                java.util.Map.of("retryAfter", seconds));
                    }
                }
                latest.setStatus(OtpStatus.REVOKED);
                latest.setRevokedAt(LocalDateTime.now());
                repository.save(latest);
            }
        }

        int ttl = switch (purpose) {
            case EMAIL_VERIFICATION -> emailTtlMinutes;
            case PHONE_VERIFICATION -> phoneTtlMinutes;
            case PASSWORD_RESET -> resetTtlMinutes;
        };
        String code = randomNumericCode();
        String salt = randomHex(16);
        OtpRecord record = new OtpRecord();
        record.setUserId(userId);
        record.setPurpose(purpose);
        record.setChannel(channel);
        record.setTarget(normalizedTarget);
        record.setSalt(salt);
        record.setCodeHash(hash(code, salt));
        record.setMaxAttempts(maxAttempts);
        record.setStatus(OtpStatus.PENDING);
        record.setExpiresAt(LocalDateTime.now().plusMinutes(ttl));
        record.setResendAt(LocalDateTime.now().plusSeconds(resendCooldownSeconds));
        repository.save(record);
        return code;
    }

    /**
     * Verifies a submitted code and consumes the record on success.
     */
    @Transactional
    public void verify(Long userId, OtpPurpose purpose, String channel, String target, String submittedCode) {
        if (submittedCode == null || submittedCode.isBlank()) {
            throw new ApiException("Enter the code we sent you", HttpStatus.BAD_REQUEST);
        }
        String normalizedTarget = target.trim().toLowerCase();
        List<OtpRecord> records = repository
                .findByUserIdAndPurposeAndChannelAndTargetOrderByCreatedAtDesc(userId, purpose, channel, normalizedTarget);
        OtpRecord record = records.stream()
                .filter(r -> r.getStatus() == OtpStatus.PENDING)
                .findFirst()
                .orElse(null);

        if (record == null) {
            throw new ApiException("This code is invalid or has already been used", HttpStatus.BAD_REQUEST);
        }
        if (record.getExpiresAt().isBefore(LocalDateTime.now())) {
            record.setStatus(OtpStatus.EXPIRED);
            repository.save(record);
            throw new ApiException("This code has expired. Request a new one", HttpStatus.BAD_REQUEST);
        }
        if (record.getAttempts() >= record.getMaxAttempts()) {
            record.setStatus(OtpStatus.EXPIRED);
            repository.save(record);
            throw new ApiException("Too many failed attempts. Request a new code",
                    HttpStatus.BAD_REQUEST, ErrorCodes.RETRY_AFTER,
                    java.util.Map.of("attempts", record.getAttempts(),
                            "maxAttempts", record.getMaxAttempts(),
                            "resendRequired", true));
        }

        if (!constantTimeEquals(hash(submittedCode, record.getSalt()), record.getCodeHash())) {
            record.setAttempts(record.getAttempts() + 1);
            repository.save(record);
            throw new ApiException("That code is incorrect. Please try again", HttpStatus.BAD_REQUEST);
        }

        record.setStatus(OtpStatus.VERIFIED);
        record.setVerifiedAt(LocalDateTime.now());
        repository.save(record);

        repository.revokePending(userId, purpose, OtpStatus.REVOKED);
    }

    /** Marks every other PENDING record for the user+purpose as REVOKED (superseded). */
    @Transactional
    public void revokeAllPending(Long userId, OtpPurpose purpose) {
        repository.revokePending(userId, purpose, OtpStatus.REVOKED);
    }

    /** TTL for the given purpose in seconds (for delivery payloads/UI). */
    public long ttlSeconds(OtpPurpose purpose) {
        return switch (purpose) {
            case EMAIL_VERIFICATION -> (long) emailTtlMinutes * 60;
            case PHONE_VERIFICATION -> (long) phoneTtlMinutes * 60;
            case PASSWORD_RESET -> (long) resetTtlMinutes * 60;
        };
    }

    /** Remaining resend cooldown (seconds) for the latest PENDING code, or 0. */
    public long resendCooldownRemaining(Long userId, OtpPurpose purpose, String channel, String target) {
        List<OtpRecord> records = repository
                .findByUserIdAndPurposeAndChannelAndTargetOrderByCreatedAtDesc(userId, purpose, channel, target);
        for (OtpRecord record : records) {
            if (record.getStatus() == OtpStatus.PENDING) {
                if (record.getResendAt() == null) {
                    return 0;
                }
                return Math.max(0, Duration.between(LocalDateTime.now(), record.getResendAt()).getSeconds());
            }
        }
        return 0;
    }

    /** Mainly called from the {@code /auth}</code> endpoints to expose delivery + cooldown state. */
    @Transactional(readOnly = true)
    public boolean hasPendingCode(Long userId, OtpPurpose purpose, String channel, String target) {
        return repository.countByUserIdAndPurposeAndChannelAndTargetAndStatus(userId, purpose, channel, target, OtpStatus.PENDING) > 0;
    }

    /** Periodic sweep: expire orphaned PENDING records. Every flow also checks TTL inline. */
    @Scheduled(fixedDelayString = "${roadnet.otp.sweep-ms:600000}")
    @Transactional
    public void expireStaleRecords() {
        LocalDateTime now = LocalDateTime.now();
        List<OtpRecord> stale = repository.findExpiredPending(now);
        for (OtpRecord record : stale) {
            record.setStatus(OtpStatus.EXPIRED);
            repository.save(record);
        }
        if (!stale.isEmpty()) {
            log.info("[OTP] swept {} expired records", stale.size());
        }
    }

    private String randomNumericCode() {
        int min = (int) Math.pow(10, codeLength - 1);
        int max = (int) Math.pow(10, codeLength);
        return String.valueOf(min + RANDOM.nextInt(max - min));
    }

    private String randomHex(int bytes) {
        byte[] bytesArr = new byte[bytes];
        RANDOM.nextBytes(bytesArr);
        return HexFormat.of().formatHex(bytesArr);
    }

    private String hash(String code, String salt) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hashed = digest.digest((salt + ":" + code).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hashed);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }

    private boolean constantTimeEquals(String a, String b) {
        return MessageDigest.isEqual(a.getBytes(StandardCharsets.UTF_8), b.getBytes(StandardCharsets.UTF_8));
    }
}