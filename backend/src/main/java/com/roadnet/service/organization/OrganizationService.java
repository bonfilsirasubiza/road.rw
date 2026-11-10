package com.roadnet.service.organization;

import com.roadnet.dto.organization.ManagedProfileCreateRequest;
import com.roadnet.dto.organization.ManagedProfileResponse;
import com.roadnet.dto.organization.OrganizationOnboardingRequest;
import com.roadnet.dto.organization.OrganizationProfileResponse;
import com.roadnet.dto.organization.OrganizationVerificationRequest;
import com.roadnet.dto.organization.OrganizationVerificationStatusResponse;
import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.model.enums.Gender;
import com.roadnet.model.enums.MaritalStatus;
import com.roadnet.model.organization.Organization;
import com.roadnet.model.organization.OrganizationStaffRole;
import com.roadnet.model.organization.OrganizationStatus;
import com.roadnet.model.organization.OrganizationVerificationStatus;
import com.roadnet.model.organization.OrganizationVerificationSubmission;
import com.roadnet.model.provider.BookingStatus;
import com.roadnet.model.provider.ListingStatus;
import com.roadnet.model.provider.ProviderProfile;
import com.roadnet.model.provider.ProviderStatus;
import com.roadnet.model.provider.ProviderVerificationTier;
import com.roadnet.model.provider.Review;
import com.roadnet.repository.CountryRepository;
import com.roadnet.repository.UserRepository;
import com.roadnet.repository.VerificationRecordRepository;
import com.roadnet.repository.organization.OrganizationRepository;
import com.roadnet.repository.organization.OrganizationStaffRoleRepository;
import com.roadnet.repository.organization.OrganizationVerificationSubmissionRepository;
import com.roadnet.repository.provider.BookingRepository;
import com.roadnet.repository.provider.ListingRepository;
import com.roadnet.repository.provider.ProviderProfileRepository;
import com.roadnet.repository.provider.ReviewRepository;
import com.roadnet.service.provider.TrustService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

import static com.roadnet.service.provider.CollectionMutator.setCollection;

@Service
public class OrganizationService {

    private final CountryRepository countryRepository;
    private final OrganizationRepository organizationRepository;
    private final OrganizationVerificationSubmissionRepository verificationRepository;
    private final OrganizationStaffRoleRepository staffRoleRepository;
    private final ProviderProfileRepository profileRepository;
    private final UserRepository userRepository;
    private final BookingRepository bookingRepository;
    private final ListingRepository listingRepository;
    private final ReviewRepository reviewRepository;
    private final VerificationRecordRepository verificationRecordRepository;
    private final TrustService trustService;
    private final OrganizationMapper mapper;
    private final OrganizationAccessHelper accessHelper;

    public OrganizationService(CountryRepository countryRepository,
                               OrganizationRepository organizationRepository,
                               OrganizationVerificationSubmissionRepository verificationRepository,
                               OrganizationStaffRoleRepository staffRoleRepository,
                               ProviderProfileRepository profileRepository,
                               UserRepository userRepository,
                               BookingRepository bookingRepository,
                               ListingRepository listingRepository,
                               ReviewRepository reviewRepository,
                               VerificationRecordRepository verificationRecordRepository,
                               TrustService trustService,
                               OrganizationMapper mapper,
                               OrganizationAccessHelper accessHelper) {
        this.countryRepository = countryRepository;
        this.organizationRepository = organizationRepository;
        this.verificationRepository = verificationRepository;
        this.staffRoleRepository = staffRoleRepository;
        this.profileRepository = profileRepository;
        this.userRepository = userRepository;
        this.bookingRepository = bookingRepository;
        this.listingRepository = listingRepository;
        this.reviewRepository = reviewRepository;
        this.verificationRecordRepository = verificationRecordRepository;
        this.trustService = trustService;
        this.mapper = mapper;
        this.accessHelper = accessHelper;
    }

    @Transactional
    public OrganizationProfileResponse onboard(User user, OrganizationOnboardingRequest request) {
        organizationRepository.findByOwnerUserId(user.getId()).ifPresent(existing -> {
            throw new ApiException("This account already owns an organization", HttpStatus.CONFLICT);
        });
        Organization org = new Organization();
        org.setOwnerUserId(user.getId());
        org.setStatus(OrganizationStatus.PENDING_ADMIN_REVIEW);
        mapper.apply(org, request);
        return toProfile(organizationRepository.save(org));
    }

    @Transactional(readOnly = true)
    public OrganizationProfileResponse getMyProfile(User user) {
        return toProfile(requireOrganization(user));
    }

    @Transactional
    public OrganizationProfileResponse updateMyProfile(User user, OrganizationOnboardingRequest request) {
        Organization org = requireOrganization(user);
        mapper.apply(org, request);
        return toProfile(organizationRepository.save(org));
    }

    @Transactional
    public OrganizationVerificationStatusResponse submitVerification(User user, OrganizationVerificationRequest request) {
        Organization org = requireOrganization(user);
        OrganizationVerificationSubmission submission = new OrganizationVerificationSubmission();
        submission.setOrganizationId(org.getId());
        submission.setBusinessDocUrl(request.getBusinessDocUrl());
        submission.setOwnerIdDocUrl(request.getOwnerIdDocUrl());
        submission.setTaxIdentifier(request.getTaxIdentifier());
        submission.setStatus(OrganizationVerificationStatus.PENDING);
        verificationRepository.save(submission);
        return verificationStatusResponse(org.getId());
    }

    @Transactional
    public OrganizationVerificationStatusResponse verificationStatus(User user) {
        Organization org = requireOrganization(user);
        return verificationStatusResponse(org.getId());
    }

    @Transactional
    public OrganizationVerificationStatusResponse markPhoneVerified(User user) {
        requireChannelVerified(user.getId(), com.roadnet.model.enums.VerificationLevel.PHONE,
                "Your phone number is not verified yet. Verify it first from Account settings.");
        Organization org = requireOrganization(user);
        raiseTier(org, ProviderVerificationTier.PHONE_VERIFIED);
        return verificationStatusResponse(org.getId());
    }

    @Transactional
    public OrganizationVerificationStatusResponse markEmailVerified(User user) {
        requireChannelVerified(user.getId(), com.roadnet.model.enums.VerificationLevel.EMAIL,
                "Your email is not verified yet. Verify it first from Account settings.");
        Organization org = requireOrganization(user);
        raiseTier(org, ProviderVerificationTier.EMAIL_VERIFIED);
        return verificationStatusResponse(org.getId());
    }

    private void requireChannelVerified(Long userId, com.roadnet.model.enums.VerificationLevel channel, String message) {
        com.roadnet.model.VerificationRecord record = verificationRecordRepository
                .findFirstByUserIdAndChannelOrderByReviewedAtDescIdDesc(userId, channel);
        if (record == null || record.getStatus() != com.roadnet.model.enums.VerificationRequestStatus.APPROVED) {
            throw new ApiException(message, HttpStatus.BAD_REQUEST);
        }
    }

    /** Submits business + owner-id docs for admin review; identity tier granted on approval. */
    @Transactional
    public OrganizationVerificationStatusResponse submitIdentity(User user, String businessDocUrl, String ownerIdDocUrl) {
        Organization org = requireOrganization(user);
        OrganizationVerificationSubmission pending = new OrganizationVerificationSubmission();
        pending.setOrganizationId(org.getId());
        pending.setBusinessDocUrl(businessDocUrl);
        pending.setOwnerIdDocUrl(ownerIdDocUrl);
        pending.setStatus(OrganizationVerificationStatus.PENDING);
        verificationRepository.save(pending);
        return verificationStatusResponse(org.getId());
    }

    private void raiseTier(Organization org, ProviderVerificationTier tier) {
        ProviderVerificationTier current = org.getVerificationLevel();
        if (current == null || tier.ordinal() > current.ordinal()) {
            org.setVerificationLevel(tier);
            organizationRepository.save(org);
        }
    }

    @Transactional
    public ManagedProfileResponse addManagedProfile(User user, ManagedProfileCreateRequest request) {
        Organization org = requireOrganization(user);
        requireActiveOrPending(org);
        accessHelper.requireFullRosterAccess(user);

        User managedUser = resolveManagedUser(request);
        if (profileRepository.findByUserId(managedUser.getId()).isPresent()) {
            throw new ApiException("That account already has a provider profile", HttpStatus.CONFLICT);
        }

        ProviderProfile profile = new ProviderProfile();
        profile.setUserId(managedUser.getId());
        profile.setOrganizationId(org.getId());
        profile.setStatus(ProviderStatus.PENDING_ADMIN_REVIEW);
        profile.setProviderType(request.getProviderType());
        profile.setBusinessName(request.getBusinessName());
        profile.setCountry(request.getCountry());
        profile.setCity(request.getCity());
        profile.setRegion(request.getRegion());
        setCollection(profile.getLanguages(), request.getLanguages());
        profile.setBio(request.getBio());
        if (request.getCategoriesOffered() == null || request.getCategoriesOffered().isEmpty()) {
            throw new ApiException("At least one category must be selected", HttpStatus.BAD_REQUEST);
        }
        setCollection(profile.getCategoriesOffered(), request.getCategoriesOffered());

        return toManagedProfile(profileRepository.save(profile));
    }

    @Transactional(readOnly = true)
    public List<ManagedProfileResponse> listManagedProfiles(User user) {
        Organization org = requireOrganization(user);
        java.util.Set<Long> accessible = accessHelper.accessibleProfileIds(user);
        return profileRepository.findByOrganizationId(org.getId()).stream()
                .filter(p -> accessible.contains(p.getId()))
                .map(this::toManagedProfile)
                .toList();
    }

    @Transactional(readOnly = true)
    public ManagedProfileResponse getManagedProfile(User user, Long id) {
        Organization org = requireOrganization(user);
        return toManagedProfile(requireManaged(org, id));
    }

    @Transactional
    public ManagedProfileResponse suspendManagedProfile(User user, Long id) {
        Organization org = requireOrganization(user);
        ProviderProfile profile = requireManaged(org, id);
        profile.setStatus(ProviderStatus.SUSPENDED);
        return toManagedProfile(profileRepository.save(profile));
    }

    @Transactional
    public ManagedProfileResponse reactivateManagedProfile(User user, Long id) {
        Organization org = requireOrganization(user);
        ProviderProfile profile = requireManaged(org, id);
        profile.setStatus(ProviderStatus.ACTIVE);
        return toManagedProfile(profileRepository.save(profile));
    }

    @Transactional
    public ManagedProfileResponse reassignManagedProfile(User user, Long id, Long staffUserId) {
        Organization org = requireOrganization(user);
        ProviderProfile profile = requireManaged(org, id);
        if (staffUserId == null) {
            throw new ApiException("A staff user id is required", HttpStatus.BAD_REQUEST);
        }
        OrganizationStaffRole role = staffRoleRepository.findByOrganizationIdAndUserId(org.getId(), staffUserId)
                .orElseThrow(() -> new ApiException("Target user is not a staff member of this organization", HttpStatus.CONFLICT));
        if (role.getScopedProviderIds() == null || role.getScopedProviderIds().isEmpty()) {
            role.getScopedProviderIds().clear();
            role.getScopedProviderIds().add(profile.getId());
        } else if (!role.getScopedProviderIds().contains(profile.getId())) {
            // Append to the existing scope; do NOT replace prior assignments.
            role.getScopedProviderIds().add(profile.getId());
        }
        staffRoleRepository.save(role);
        return toManagedProfile(profile);
    }

    @Transactional
    public void deleteManagedProfile(User user, Long id) {
        Organization org = requireOrganization(user);
        ProviderProfile profile = requireManaged(org, id);
        profile.setOrganizationId(null);
        profile.setStatus(ProviderStatus.PENDING_ADMIN_REVIEW);
        profileRepository.save(profile);
    }

    // ---- helpers ----

    private OrganizationProfileResponse toProfile(Organization org) {
        boolean verified = isVerified(org.getId());
        long count = profileRepository.findByOrganizationId(org.getId()).size();
        return mapper.toResponse(org, count, verified);
    }

    private boolean isVerified(Long organizationId) {
        List<OrganizationVerificationSubmission> subs =
                verificationRepository.findByOrganizationIdOrderBySubmittedAtDesc(organizationId);
        return !subs.isEmpty() && subs.get(0).getStatus() == OrganizationVerificationStatus.APPROVED;
    }

    private OrganizationVerificationStatusResponse verificationStatusResponse(Long organizationId) {
        OrganizationVerificationStatusResponse response = new OrganizationVerificationStatusResponse();
        Organization org = organizationRepository.findById(organizationId).orElse(null);
        List<OrganizationVerificationSubmission> subs =
                verificationRepository.findByOrganizationIdOrderBySubmittedAtDesc(organizationId);
        boolean docApproved = !subs.isEmpty() && subs.get(0).getStatus() == OrganizationVerificationStatus.APPROVED;
        if (org != null) {
            ProviderVerificationTier tier = org.getVerificationLevel() == null
                    ? ProviderVerificationTier.NONE : org.getVerificationLevel();
            if (docApproved && tier.ordinal() < ProviderVerificationTier.IDENTITY_VERIFIED.ordinal()) {
                tier = ProviderVerificationTier.IDENTITY_VERIFIED;
                org.setVerificationLevel(tier);
                organizationRepository.save(org);
            }
            response.setProfileStatus(org.getStatus() == null ? null : org.getStatus().name());
            response.setVerificationLevel(tier.name());
            response.setPhoneVerified(tier.ordinal() >= ProviderVerificationTier.PHONE_VERIFIED.ordinal());
            response.setEmailVerified(tier.ordinal() >= ProviderVerificationTier.EMAIL_VERIFIED.ordinal());
            response.setIdentityVerified(tier.ordinal() >= ProviderVerificationTier.IDENTITY_VERIFIED.ordinal());
            response.setCommunityTrusted(tier.ordinal() >= ProviderVerificationTier.COMMUNITY_TRUSTED.ordinal());
        }
        /* The admin partner-review reason takes precedence over the generic
           document-verification message so the applicant sees the real cause. */
        if (org != null && org.getRejectionReason() != null) {
            response.setRejectionReason(org.getRejectionReason());
        }
        if (subs.isEmpty()) {
            response.setStatus("NONE");
            return response;
        }
        OrganizationVerificationSubmission latest = subs.get(0);
        response.setStatus(latest.getStatus().name());
        response.setSubmittedAt(latest.getSubmittedAt().toString());
        if (latest.getStatus() == OrganizationVerificationStatus.REJECTED
                && response.getRejectionReason() == null) {
            response.setRejectionReason("Verification submission was not approved");
        }
        return response;
    }

    private User resolveManagedUser(ManagedProfileCreateRequest request) {
        if (request.getEmail() != null && !request.getEmail().isBlank()) {
            User byEmail = userRepository.findByEmail(request.getEmail()).orElse(null);
            if (byEmail != null) {
                return byEmail;
            }
        }
        User created = new User();
        String base = (request.getEmail() != null && !request.getEmail().isBlank())
                ? request.getEmail() : "managed-" + System.currentTimeMillis() + "@roadnet.org";
        created.setEmail(base);
        created.setUsername(User.usernameFromEmail(base));
        created.setPasswordHash("NO_LOGIN-MANAGED");
        created.setDisplayName(request.getDisplayName() == null || request.getDisplayName().isBlank()
                ? (request.getBusinessName() == null ? "Managed Provider" : request.getBusinessName())
                : request.getDisplayName());
        created.setDob(LocalDate.of(1990, 1, 1));
        created.setGender(Gender.UNDISCLOSED);
        created.setMaritalStatus(MaritalStatus.UNDISCLOSED);
        created.setCountry(resolveCountry(request.getCountry()));
        created.setCity(request.getCity());
        return userRepository.save(created);
    }

    private com.roadnet.model.Country resolveCountry(String name) {
        if (name == null || name.isBlank()) {
            return null;
        }
        return countryRepository.findByNameIgnoreCase(name.trim()).orElse(null);
    }

    private ManagedProfileResponse toManagedProfile(ProviderProfile profile) {
        ManagedProfileResponse response = new ManagedProfileResponse();
        response.setId(profile.getId());
        response.setUserId(profile.getUserId());
        response.setOrganizationId(profile.getOrganizationId());
        response.setBusinessName(profile.getBusinessName());
        response.setProviderType(profile.getProviderType() == null ? null : profile.getProviderType().name());
        response.setCategoriesOffered(profile.getCategoriesOffered());
        response.setStatus(profile.getStatus() == null ? null : profile.getStatus().name());
        response.setCreatedAt(profile.getCreatedAt() == null ? null : profile.getCreatedAt().toString());

        userRepository.findById(profile.getUserId()).ifPresent(u -> {
            response.setDisplayName(u.getDisplayName());
        });
        if (response.getDisplayName() == null && profile.getBusinessName() != null) {
            response.setDisplayName(profile.getBusinessName());
        }

        TrustService.TrustResult trust = trustService.evaluate(profile.getUserId());
        response.setTrustScore(trust.score());
        response.setVerified(trust.verified());
        response.setCompleteness(trustService.fullCompleteness(profile.getUserId()).score());

        response.setLiveListings(listingRepository.countByProviderUserIdAndStatus(profile.getUserId(), ListingStatus.LIVE));
        response.setConfirmedBookings(bookingRepository.countByProviderUserIdAndStatus(profile.getUserId(), BookingStatus.CONFIRMED));
        response.setCompletedBookings(bookingRepository.countByProviderUserIdAndStatus(profile.getUserId(), BookingStatus.COMPLETED));
        List<Review> reviews = reviewRepository.findByProviderUserIdOrderByCreatedAtDesc(profile.getUserId());
        if (!reviews.isEmpty()) {
            response.setAverageRating(Math.round(reviews.stream().mapToInt(Review::getRating).average().orElse(0) * 10.0) / 10.0);
        }

        if (profile.getOrganizationId() != null) {
            assignStaff(response, profile);
        }
        return response;
    }

    private void assignStaff(ManagedProfileResponse response, ProviderProfile profile) {
        List<OrganizationStaffRole> roles = findScopedRolesFor(profile);
        if (roles.isEmpty()) {
            return;
        }
        OrganizationStaffRole first = roles.get(0);
        userRepository.findById(first.getUserId()).ifPresent(u -> response.setAssignedStaffName(u.getDisplayName()));
    }

    private List<OrganizationStaffRole> findScopedRolesFor(ProviderProfile profile) {
        return staffRoleRepository.findByOrganizationId(profile.getOrganizationId()).stream()
                .filter(r -> r.getScopedProviderIds() != null
                        && r.getScopedProviderIds().contains(profile.getId()))
                .toList();
    }

    private Organization requireOrganization(User user) {
        return accessHelper.requireOrganization(user);
    }

    private void requireActiveOrPending(Organization org) {
        if (org.getStatus() != OrganizationStatus.ACTIVE && org.getStatus() != OrganizationStatus.PENDING_ADMIN_REVIEW) {
            throw new ApiException("Organization is " + org.getStatus() + " and cannot manage profiles", HttpStatus.CONFLICT);
        }
    }

    private ProviderProfile requireManaged(Organization org, Long id) {
        ProviderProfile profile = profileRepository.findById(id)
                .orElseThrow(() -> new ApiException("Managed profile not found", HttpStatus.NOT_FOUND));
        if (profile.getOrganizationId() == null || !profile.getOrganizationId().equals(org.getId())) {
            throw new ApiException("Managed profile is not part of this organization", HttpStatus.FORBIDDEN);
        }
        User caller = com.roadnet.security.CurrentUser.get();
        if (!accessHelper.accessibleProfileIds(caller).contains(profile.getId())) {
            throw new ApiException("This managed profile is outside your assigned scope", HttpStatus.FORBIDDEN);
        }
        return profile;
    }
}