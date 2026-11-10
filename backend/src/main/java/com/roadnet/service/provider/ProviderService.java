package com.roadnet.service.provider;

import com.roadnet.dto.provider.OnboardingRequest;
import com.roadnet.dto.provider.ProviderProfileResponse;
import com.roadnet.dto.provider.VerificationRequest;
import com.roadnet.dto.provider.VerificationStatusResponse;
import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.model.provider.ProviderProfile;
import com.roadnet.model.provider.ProviderStatus;
import com.roadnet.model.provider.ProviderVerificationTier;
import com.roadnet.model.provider.VerificationStatus;
import com.roadnet.model.provider.VerificationSubmission;
import com.roadnet.model.provider.VerificationType;
import com.roadnet.repository.VerificationRecordRepository;
import com.roadnet.repository.provider.ProviderProfileRepository;
import com.roadnet.repository.provider.VerificationSubmissionRepository;
import com.roadnet.rewards.model.PointsAction;
import com.roadnet.rewards.service.RewardsCoreService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ProviderService {

    private final ProviderProfileRepository profileRepository;
    private final VerificationSubmissionRepository verificationRepository;
    private final VerificationRecordRepository verificationRecordRepository;
    private final ProviderMapper mapper;
    private final RewardsCoreService rewardsCore;

    public ProviderService(ProviderProfileRepository profileRepository,
                           VerificationSubmissionRepository verificationRepository,
                           VerificationRecordRepository verificationRecordRepository,
                           ProviderMapper mapper,
                           RewardsCoreService rewardsCore) {
        this.profileRepository = profileRepository;
        this.verificationRepository = verificationRepository;
        this.verificationRecordRepository = verificationRecordRepository;
        this.mapper = mapper;
        this.rewardsCore = rewardsCore;
    }

    @Transactional
    public ProviderProfileResponse onboard(User user, OnboardingRequest request) {
        profileRepository.findByUserId(user.getId()).ifPresent(existing -> {
            throw new ApiException("Provider profile already exists for this account", HttpStatus.CONFLICT);
        });

        ProviderProfile profile = new ProviderProfile();
        profile.setUserId(user.getId());
        profile.setStatus(ProviderStatus.PENDING_ADMIN_REVIEW);
        mapper.applyOnboarding(profile, request, user);

        return mapper.toResponse(profileRepository.save(profile));
    }

    @Transactional(readOnly = true)
    public ProviderProfileResponse getMyProfile(User user) {
        return mapper.toResponse(requireProfile(user));
    }

    @Transactional(readOnly = true)
    public ProviderProfileResponse getMyProfileSafe(User user) {
        return profileRepository.findByUserId(user.getId())
                .map(mapper::toResponse)
                .orElse(null);
    }

    @Transactional
    public ProviderProfileResponse updateMyProfile(User user, OnboardingRequest request) {
        ProviderProfile profile = requireProfile(user);
        mapper.applyOnboarding(profile, request, user);
        return mapper.toResponse(profileRepository.save(profile));
    }

    @Transactional
    public VerificationStatusResponse submitVerification(User user, VerificationRequest request) {
        ProviderProfile profile = requireProfile(user);
        VerificationSubmission submission = new VerificationSubmission();
        submission.setProviderProfileId(profile.getId());
        submission.setType(request.getType());
        submission.setDocumentUrl(request.getDocumentUrl());
        submission.setStatus(VerificationStatus.PENDING);
        verificationRepository.save(submission);
        return getVerificationStatus(user);
    }

    @Transactional
    public VerificationStatusResponse markPhoneVerified(User user) {
        requireChannelVerified(user.getId(), com.roadnet.model.enums.VerificationLevel.PHONE,
                "Your phone number is not verified yet. Verify it first from Account settings.");
        ProviderProfile profile = requireProfile(user);
        if (profile.getVerificationLevel() == null
                || profile.getVerificationLevel().ordinal() < ProviderVerificationTier.PHONE_VERIFIED.ordinal()) {
            rewardsCore.award(user.getId(), PointsAction.PHONE_VERIFIED, "PROVIDER_PHONE", profile.getId(),
                    PointsAction.PHONE_VERIFIED.getValue(), "Phone verified on provider profile");
        }
        raiseTier(profile, ProviderVerificationTier.PHONE_VERIFIED);
        return getVerificationStatus(user);
    }

    @Transactional
    public VerificationStatusResponse markEmailVerified(User user) {
        requireChannelVerified(user.getId(), com.roadnet.model.enums.VerificationLevel.EMAIL,
                "Your email is not verified yet. Verify it first from Account settings.");
        ProviderProfile profile = requireProfile(user);
        raiseTier(profile, ProviderVerificationTier.EMAIL_VERIFIED);
        return getVerificationStatus(user);
    }

    private void requireChannelVerified(Long userId, com.roadnet.model.enums.VerificationLevel channel, String message) {
        com.roadnet.model.VerificationRecord record = verificationRecordRepository
                .findFirstByUserIdAndChannelOrderByReviewedAtDescIdDesc(userId, channel);
        if (record == null || record.getStatus() != com.roadnet.model.enums.VerificationRequestStatus.APPROVED) {
            throw new ApiException(message, HttpStatus.BAD_REQUEST);
        }
    }

    /** Submits identity verification for admin review; the tier is only granted on approval. */
    @Transactional
    public VerificationStatusResponse submitIdentity(User user, String documentUrl) {
        ProviderProfile profile = requireProfile(user);
        List<VerificationSubmission> subs =
                verificationRepository.findByProviderProfileIdOrderBySubmittedAtDesc(profile.getId());
        VerificationSubmission pending = subs.isEmpty() ? null
                : (subs.get(0).getType() == VerificationType.ID &&
                        subs.get(0).getStatus() == VerificationStatus.PENDING ? subs.get(0) : null);
        if (pending == null) {
            pending = new VerificationSubmission();
            pending.setProviderProfileId(profile.getId());
            pending.setType(VerificationType.ID);
            pending.setStatus(VerificationStatus.PENDING);
        }
        if (documentUrl != null && !documentUrl.isBlank()) {
            pending.setDocumentUrl(documentUrl);
        }
        verificationRepository.save(pending);
        return getVerificationStatus(user);
    }

    private void raiseTier(ProviderProfile profile, ProviderVerificationTier tier) {
        ProviderVerificationTier current = profile.getVerificationLevel();
        if (current == null || tier.ordinal() > current.ordinal()) {
            profile.setVerificationLevel(tier);
            profileRepository.save(profile);
        }
    }

    @Transactional(readOnly = true)
    public VerificationStatusResponse getVerificationStatus(User user) {
        ProviderProfile profile = requireProfile(user);
        List<VerificationSubmission> submissions =
                verificationRepository.findByProviderProfileIdOrderBySubmittedAtDesc(profile.getId());
        VerificationStatusResponse response = new VerificationStatusResponse();
        response.setProviderProfileId(profile.getId());
        response.setProfileStatus(profile.getStatus() == null ? null : profile.getStatus().name());
        response.setRejectionReason(profile.getRejectionReason());
        applyTier(response, profile.getVerificationLevel() == null ? ProviderVerificationTier.NONE : profile.getVerificationLevel());
        if (submissions.isEmpty()) {
            response.setHasSubmission(false);
            return response;
        }
        VerificationSubmission latest = submissions.get(0);
        response.setHasSubmission(true);
        response.setSubmissionType(latest.getType().name());
        response.setStatus(latest.getStatus().name());
        response.setSubmittedAt(latest.getSubmittedAt());
        List<VerificationSubmission> ids = submissions.stream()
                .filter(s -> s.getType() == VerificationType.ID)
                .toList();
        if (!ids.isEmpty()) {
            response.setIdentitySubmissionStatus(ids.get(0).getStatus().name());
        }
        return response;
    }

    private void applyTier(VerificationStatusResponse response, ProviderVerificationTier tier) {
        response.setVerificationLevel(tier.name());
        response.setPhoneVerified(tier.ordinal() >= ProviderVerificationTier.PHONE_VERIFIED.ordinal());
        response.setEmailVerified(tier.ordinal() >= ProviderVerificationTier.EMAIL_VERIFIED.ordinal());
        response.setIdentityVerified(tier.ordinal() >= ProviderVerificationTier.IDENTITY_VERIFIED.ordinal());
        response.setCommunityTrusted(tier.ordinal() >= ProviderVerificationTier.COMMUNITY_TRUSTED.ordinal());
    }

    private ProviderProfile requireProfile(User user) {
        return profileRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ApiException(
                        "Provider profile not found. Complete onboarding first", HttpStatus.NOT_FOUND));
    }
}