package com.roadnet.dto.provider;

import java.time.LocalDateTime;

public class VerificationStatusResponse {

    private boolean hasSubmission;
    private Long providerProfileId;
    private String submissionType;
    private String status;
    private LocalDateTime submittedAt;

    private String verificationLevel;
    private boolean phoneVerified;
    private boolean emailVerified;
    private boolean identityVerified;
    private boolean communityTrusted;
    private String identitySubmissionStatus;
    private String profileStatus;
    /** Present only when profileStatus is REJECTED; explains the decision to the applicant. */
    private String rejectionReason;

    public boolean isHasSubmission() {
        return hasSubmission;
    }

    public void setHasSubmission(boolean hasSubmission) {
        this.hasSubmission = hasSubmission;
    }

    public Long getProviderProfileId() {
        return providerProfileId;
    }

    public void setProviderProfileId(Long providerProfileId) {
        this.providerProfileId = providerProfileId;
    }

    public String getSubmissionType() {
        return submissionType;
    }

    public void setSubmissionType(String submissionType) {
        this.submissionType = submissionType;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public LocalDateTime getSubmittedAt() {
        return submittedAt;
    }

    public void setSubmittedAt(LocalDateTime submittedAt) {
        this.submittedAt = submittedAt;
    }

    public String getVerificationLevel() {
        return verificationLevel;
    }

    public void setVerificationLevel(String verificationLevel) {
        this.verificationLevel = verificationLevel;
    }

    public boolean isPhoneVerified() {
        return phoneVerified;
    }

    public void setPhoneVerified(boolean phoneVerified) {
        this.phoneVerified = phoneVerified;
    }

    public boolean isEmailVerified() {
        return emailVerified;
    }

    public void setEmailVerified(boolean emailVerified) {
        this.emailVerified = emailVerified;
    }

    public boolean isIdentityVerified() {
        return identityVerified;
    }

    public void setIdentityVerified(boolean identityVerified) {
        this.identityVerified = identityVerified;
    }

    public boolean isCommunityTrusted() {
        return communityTrusted;
    }

    public void setCommunityTrusted(boolean communityTrusted) {
        this.communityTrusted = communityTrusted;
    }

    public String getIdentitySubmissionStatus() {
        return identitySubmissionStatus;
    }

    public void setIdentitySubmissionStatus(String identitySubmissionStatus) {
        this.identitySubmissionStatus = identitySubmissionStatus;
    }

    public String getProfileStatus() {
        return profileStatus;
    }

    public void setProfileStatus(String profileStatus) {
        this.profileStatus = profileStatus;
    }

    public String getRejectionReason() {
        return rejectionReason;
    }

    public void setRejectionReason(String rejectionReason) {
        this.rejectionReason = rejectionReason;
    }
}