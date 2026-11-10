package com.roadnet.dto;

import java.time.LocalDateTime;

/**
 * User-facing verification status: which channels have been proven and whether
 * the account is considered verified. Safe to expose to the owner.
 */
public class UserVerificationStatusResponse {

    private boolean verified;
    private String verificationLevel;
    private boolean emailVerified;
    private boolean phoneVerified;
    private String email;
    private String phoneNumber;

    /** Dev-only: masked delivery target (never the code). */
    private LocalDateTime emailCodeSentAt;
    private LocalDateTime phoneCodeSentAt;
    private LocalDateTime passwordResetSentAt;

    public boolean isVerified() { return verified; }
    public void setVerified(boolean verified) { this.verified = verified; }
    public String getVerificationLevel() { return verificationLevel; }
    public void setVerificationLevel(String verificationLevel) { this.verificationLevel = verificationLevel; }
    public boolean isEmailVerified() { return emailVerified; }
    public void setEmailVerified(boolean emailVerified) { this.emailVerified = emailVerified; }
    public boolean isPhoneVerified() { return phoneVerified; }
    public void setPhoneVerified(boolean phoneVerified) { this.phoneVerified = phoneVerified; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPhoneNumber() { return phoneNumber; }
    public void setPhoneNumber(String phoneNumber) { this.phoneNumber = phoneNumber; }
    public LocalDateTime getEmailCodeSentAt() { return emailCodeSentAt; }
    public void setEmailCodeSentAt(LocalDateTime emailCodeSentAt) { this.emailCodeSentAt = emailCodeSentAt; }
    public LocalDateTime getPhoneCodeSentAt() { return phoneCodeSentAt; }
    public void setPhoneCodeSentAt(LocalDateTime phoneCodeSentAt) { this.phoneCodeSentAt = phoneCodeSentAt; }
    public LocalDateTime getPasswordResetSentAt() { return passwordResetSentAt; }
    public void setPasswordResetSentAt(LocalDateTime passwordResetSentAt) { this.passwordResetSentAt = passwordResetSentAt; }
}