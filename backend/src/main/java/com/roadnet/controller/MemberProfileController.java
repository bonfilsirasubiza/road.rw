package com.roadnet.controller;

import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.PassportService;
import com.roadnet.service.trust.CommunityTrustService;
import com.roadnet.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * A single member's public profile. Notifications deep-link here ("see where
 * they are going", "see who liked you") so the recipient lands on real data
 * rather than a dead-end list.
 *
 * <p>Only fields a member has chosen to publish are returned: no email, phone,
 * identity document number, wallet balance or verification submission data.</p>
 */
@RestController
@RequestMapping("/api/members")
public class MemberProfileController {

    private final UserRepository userRepository;
    private final PassportService passportService;
    private final CommunityTrustService trustService;
    private final com.roadnet.service.AccessFormulaService accessFormulaService;
    private final com.roadnet.service.PhotoPrivacyService photoPrivacyService;

    public MemberProfileController(UserRepository userRepository,
                                   PassportService passportService,
                                   CommunityTrustService trustService,
                                   com.roadnet.service.AccessFormulaService accessFormulaService,
                                   com.roadnet.service.PhotoPrivacyService photoPrivacyService) {
        this.userRepository = userRepository;
        this.passportService = passportService;
        this.trustService = trustService;
        this.accessFormulaService = accessFormulaService;
        this.photoPrivacyService = photoPrivacyService;
    }

    @GetMapping("/{userId}")
    public Map<String, Object> profile(@PathVariable Long userId) {
        User viewer = CurrentUser.get();
        User member = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException("Member not found", HttpStatus.NOT_FOUND));

        if (viewer == null || !viewer.getId().equals(userId)) {
            boolean shareable = member.isProfileCompleted() && member.isDiscoverable();
            if (!shareable) {
                throw new ApiException("This profile is not available", HttpStatus.NOT_FOUND);
            }
        }

        Map<String, Object> profile = new LinkedHashMap<>();
        profile.put("id", member.getId());
        profile.put("displayName", member.getDisplayName());
        profile.put("profileImage", photoPrivacyService.profileImageFor(viewer, member));
        profile.put("backgroundImage", photoPrivacyService.backgroundImageFor(viewer, member));
        profile.put("photosHidden", member.shouldHidePhotos()
                && !photoPrivacyService.canViewPhotos(viewer, member));
        profile.put("profession", member.getProfession());
        profile.put("bio", member.getBio());
        profile.put("gender", member.getGender() == null ? null : member.getGender().name());
        profile.put("city", member.getCity());
        profile.put("country", member.getCountry() == null ? null : member.getCountry().getName());
        profile.put("nationality", member.getNationality());
        profile.put("verified", member.isVerified());
        // Same field every other member surface returns (UserMapper), so the
        // Road Manager tick renders from real entitlement state instead of
        // being absent here and re-derived per screen.
        profile.put("blueTick", accessFormulaService.isRoadManagerEligible(member));
        profile.put("verificationLevel",
                member.getVerificationLevel() == null ? null : member.getVerificationLevel().name());
        profile.put("isSelf", viewer != null && viewer.getId().equals(userId));
        profile.put("createdAt", member.getCreatedAt());
        profile.put("passport", passportService.activeTripFor(userId));
        profile.put("trust", trustService.getTrustExplanation(userId));
        return profile;
    }
}
