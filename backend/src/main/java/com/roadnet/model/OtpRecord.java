package com.roadnet.model;

import com.roadnet.model.enums.OtpPurpose;
import com.roadnet.model.enums.OtpStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

/**
 * Secure storage of one-time passcodes and tokens.
 *
 * <p>The raw code/token is NEVER persisted: only a salted SHA-256 hash is
 * stored, so a database leak does not expose usable codes. Codes are
 * single-use ({@code status} is flipped on successful verification), expire
 * after a TTL, are limited to a bounded number of attempts, and have a resend
 * cooldown to prevent OTP bombing.
 */
@Entity
@Table(name = "otp_records")
public class OtpRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 25)
    private OtpPurpose purpose;

    /** Delivery channel for this code: EMAIL or PHONE (matches VerificationLevel). */
    @Column(name = "channel", nullable = false, length = 10)
    private String channel;

    /** The address the code was sent to (email or phone number). */
    @Column(nullable = false, length = 255)
    private String target;

    /** Salted SHA-256 hash of the code — the clear-text code is never stored. */
    @Column(name = "code_hash", nullable = false, length = 64)
    private String codeHash;

    /** Per-record random salt mixed into {@link #codeHash}. */
    @Column(nullable = false, length = 32)
    private String salt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 12)
    private OtpStatus status = OtpStatus.PENDING;

    @Column(nullable = false)
    private int attempts = 0;

    @Column(name = "max_attempts", nullable = false)
    private int maxAttempts = 5;

    @Column(name = "expires_at", nullable = false)
    private LocalDateTime expiresAt;

    /** Earliest moment a new code may be issued for the same target+user. */
    @Column(name = "resend_at")
    private LocalDateTime resendAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "verified_at")
    private LocalDateTime verifiedAt;

    @Column(name = "revoked_at")
    private LocalDateTime revokedAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (status == null) {
            status = OtpStatus.PENDING;
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public OtpPurpose getPurpose() { return purpose; }
    public void setPurpose(OtpPurpose purpose) { this.purpose = purpose; }
    public String getChannel() { return channel; }
    public void setChannel(String channel) { this.channel = channel; }
    public String getTarget() { return target; }
    public void setTarget(String target) { this.target = target; }
    public String getCodeHash() { return codeHash; }
    public void setCodeHash(String codeHash) { this.codeHash = codeHash; }
    public String getSalt() { return salt; }
    public void setSalt(String salt) { this.salt = salt; }
    public OtpStatus getStatus() { return status; }
    public void setStatus(OtpStatus status) { this.status = status; }
    public int getAttempts() { return attempts; }
    public void setAttempts(int attempts) { this.attempts = attempts; }
    public int getMaxAttempts() { return maxAttempts; }
    public void setMaxAttempts(int maxAttempts) { this.maxAttempts = maxAttempts; }
    public LocalDateTime getExpiresAt() { return expiresAt; }
    public void setExpiresAt(LocalDateTime expiresAt) { this.expiresAt = expiresAt; }
    public LocalDateTime getResendAt() { return resendAt; }
    public void setResendAt(LocalDateTime resendAt) { this.resendAt = resendAt; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getVerifiedAt() { return verifiedAt; }
    public void setVerifiedAt(LocalDateTime verifiedAt) { this.verifiedAt = verifiedAt; }
    public LocalDateTime getRevokedAt() { return revokedAt; }
    public void setRevokedAt(LocalDateTime revokedAt) { this.revokedAt = revokedAt; }
}