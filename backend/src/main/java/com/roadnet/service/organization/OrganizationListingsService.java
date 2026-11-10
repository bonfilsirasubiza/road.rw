package com.roadnet.service.organization;

import com.roadnet.dto.organization.OrganizationAvailabilityResponse;
import com.roadnet.dto.organization.OrganizationListingResponse;
import com.roadnet.dto.provider.ListingRequest;
import com.roadnet.dto.provider.ListingResponse;
import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.model.organization.Organization;
import com.roadnet.model.provider.AvailabilitySlot;
import com.roadnet.model.provider.Listing;
import com.roadnet.model.provider.ListingStatus;
import com.roadnet.model.provider.ProviderProfile;
import com.roadnet.model.provider.ProviderStatus;
import com.roadnet.model.provider.ServiceCategory;
import com.roadnet.repository.UserRepository;
import com.roadnet.repository.organization.OrganizationRepository;
import com.roadnet.repository.organization.OrganizationStaffRoleRepository;
import com.roadnet.repository.provider.AvailabilitySlotRepository;
import com.roadnet.repository.provider.BookingRepository;
import com.roadnet.repository.provider.ListingRepository;
import com.roadnet.repository.provider.ProviderProfileRepository;
import com.roadnet.service.provider.ListingMapper;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/**
 * Aggregation layer over the existing Provider Listing/AvailabilitySlot entities.
 * No duplicate listing tables — every listing and slot still lives in the same
 * Provider tables, just filtered by the roster's provider user ids.
 */
@Service
public class OrganizationListingsService {

    private final OrganizationRepository organizationRepository;
    private final ProviderProfileRepository profileRepository;
    private final ListingRepository listingRepository;
    private final AvailabilitySlotRepository slotRepository;
    private final BookingRepository bookingRepository;
    private final UserRepository userRepository;
    private final ListingMapper listingMapper;
    private final OrganizationAccessHelper accessHelper;

    public OrganizationListingsService(OrganizationRepository organizationRepository,
                                       ProviderProfileRepository profileRepository,
                                       ListingRepository listingRepository,
                                       AvailabilitySlotRepository slotRepository,
                                       BookingRepository bookingRepository,
                                       UserRepository userRepository,
                                       ListingMapper listingMapper,
                                       OrganizationAccessHelper accessHelper) {
        this.organizationRepository = organizationRepository;
        this.profileRepository = profileRepository;
        this.listingRepository = listingRepository;
        this.slotRepository = slotRepository;
        this.bookingRepository = bookingRepository;
        this.userRepository = userRepository;
        this.listingMapper = listingMapper;
        this.accessHelper = accessHelper;
    }

    @Transactional(readOnly = true)
    public List<OrganizationListingResponse> listAll(User user, Long profileId, String category, String status) {
        Organization org = accessHelper.requireOrganization(user);
        List<ProviderProfile> roster = rosterInScope(user, org, profileId);
        if (profileId != null && roster.stream().noneMatch(p -> p.getId().equals(profileId))) {
            throw new ApiException("This managed profile is outside your assigned scope", HttpStatus.FORBIDDEN);
        }
        List<OrganizationListingResponse> result = new ArrayList<>();
        for (ProviderProfile profile : roster) {
            if (profileId != null && !profile.getId().equals(profileId)) {
                continue;
            }
            for (Listing listing : listFor(profile, category, status)) {
                result.add(toResponse(profile, listing));
            }
        }
        result.sort(Comparator.comparing(r -> r.getListing().getUpdatedAt() == null ? "" : r.getListing().getUpdatedAt(), Comparator.reverseOrder()));
        return result;
    }

    private List<Listing> listFor(ProviderProfile profile, String category, String status) {
        List<Listing> listings = listingRepository.findByProviderUserIdOrderByUpdatedAtDesc(profile.getUserId());
        List<Listing> filtered = new ArrayList<>();
        for (Listing listing : listings) {
            if (category != null && !category.isBlank()
                    && (listing.getCategory() == null || !listing.getCategory().name().equalsIgnoreCase(category))) {
                continue;
            }
            if (status != null && !status.isBlank()
                    && (listing.getStatus() == null || !listing.getStatus().name().equalsIgnoreCase(status))) {
                continue;
            }
            filtered.add(listing);
        }
        return filtered;
    }

    @Transactional
    public OrganizationListingResponse createOnBehalf(User user, Long profileId, ListingRequest request) {
        Organization org = accessHelper.requireOrganization(user);
        accessHelper.requireProfileAccess(user, profileId);
        ProviderProfile profile = requireInRoster(profileRepository.findByOrganizationId(org.getId()), profileId);
        if (profile.getStatus() != ProviderStatus.ACTIVE) {
            throw new ApiException("Managed profile must be ACTIVE before publishing listings", HttpStatus.CONFLICT);
        }
        if (request.getCategory() == null) {
            throw new ApiException("A category is required", HttpStatus.BAD_REQUEST);
        }
        try {
            ServiceCategory.valueOf(request.getCategory().name());
        } catch (IllegalArgumentException e) {
            throw new ApiException("Unsupported category", HttpStatus.BAD_REQUEST);
        }
        Listing listing = new Listing();
        listing.setProviderUserId(profile.getUserId());
        listing.setStatus(ListingStatus.PENDING_APPROVAL);
        listingMapper.apply(listing, request);
        listingRepository.save(listing);
        return toResponse(profile, listing);
    }

    /**
     * Adds an availability slot on behalf of a managed profile, reusing the same
     * AvailabilitySlot table. The slot attaches to a listing owned by that profile.
     */
    @Transactional
    public com.roadnet.dto.organization.SlotOnBehalfResponse addSlotOnBehalf(User user, Long profileId, Long listingId,
                                                                             com.roadnet.dto.organization.SlotOnBehalfRequest request) {
        Organization org = accessHelper.requireOrganization(user);
        accessHelper.requireProfileAccess(user, profileId);
        ProviderProfile profile = requireInRoster(profileRepository.findByOrganizationId(org.getId()), profileId);
        Listing listing = listingRepository.findById(listingId)
                .orElseThrow(() -> new ApiException("Listing not found", HttpStatus.NOT_FOUND));
        if (!listing.getProviderUserId().equals(profile.getUserId())) {
            throw new ApiException("Listing does not belong to this managed profile", HttpStatus.BAD_REQUEST);
        }
        if (slotRepository.existsByListingIdAndStartTime(listingId, request.getStartTime())) {
            throw new ApiException("A slot at this time already exists for this listing", HttpStatus.CONFLICT);
        }
        AvailabilitySlot slot = new AvailabilitySlot();
        slot.setListingId(listingId);
        slot.setProviderUserId(profile.getUserId());
        slot.setStartTime(request.getStartTime());
        slot.setDurationMinutes(request.getDurationMinutes() <= 0 ? 60 : request.getDurationMinutes());
        slot.setLocked(false);
        AvailabilitySlot saved = slotRepository.save(slot);
        com.roadnet.dto.organization.SlotOnBehalfResponse response = new com.roadnet.dto.organization.SlotOnBehalfResponse();
        response.setSlotId(saved.getId());
        response.setListingId(listingId);
        response.setProfileId(profileId);
        response.setStartTime(saved.getStartTime().toString());
        response.setDurationMinutes(saved.getDurationMinutes());
        response.setLocked(saved.isLocked());
        return response;
    }

    @Transactional(readOnly = true)
    public List<OrganizationAvailabilityResponse> consolidatedAvailability(User user, Long profileId) {
        Organization org = accessHelper.requireOrganization(user);
        List<ProviderProfile> roster = rosterInScope(user, org, profileId);
        if (profileId != null) {
            requireInRoster(roster, profileId);
        }
        List<OrganizationAvailabilityResponse> result = new ArrayList<>();
        for (ProviderProfile profile : roster) {
            if (profileId != null && !profile.getId().equals(profileId)) {
                continue;
            }
            List<Listing> listings = listingRepository.findByProviderUserIdOrderByUpdatedAtDesc(profile.getUserId());
            for (Listing listing : listings) {
                for (AvailabilitySlot slot : slotRepository.findByListingIdOrderByStartTimeAsc(listing.getId())) {
                    OrganizationAvailabilityResponse r = new OrganizationAvailabilityResponse();
                    r.setProfileId(profile.getId());
                    r.setProfileName(displayName(profile));
                    r.setListingId(listing.getId());
                    r.setListingTitle(listing.getTitle());
                    r.setSlotId(slot.getId());
                    r.setStartTime(slot.getStartTime() == null ? null : slot.getStartTime().toString());
                    r.setDurationMinutes(slot.getDurationMinutes());
                    r.setLocked(slot.isLocked());
                    r.setBookingReference(slot.getBookingReference());
                    result.add(r);
                }
            }
        }
        result.sort(Comparator.comparing(OrganizationAvailabilityResponse::getStartTime,
                Comparator.nullsLast(Comparator.naturalOrder())));
        return result;
    }

    private OrganizationListingResponse toResponse(ProviderProfile profile, Listing listing) {
        long blocked = slotRepository.countByListingIdAndLocked(listing.getId(), true);
        long available = slotRepository.findByListingIdOrderByStartTimeAsc(listing.getId()).stream()
                .filter(s -> !s.isLocked()).count();
        BigDecimal earned = BigDecimal.ZERO;
        if (listing.getPrice() != null) {
            long completed = bookingRepository.findByProviderUserIdAndStatus(listing.getProviderUserId(), com.roadnet.model.provider.BookingStatus.COMPLETED)
                    .stream().filter(b -> b.getListingId().equals(listing.getId())).count();
            earned = listing.getPrice().multiply(BigDecimal.valueOf(completed));
        }
        ListingResponse listingResponse = listingMapper.toResponse(listing, available, blocked, earned);
        OrganizationListingResponse response = new OrganizationListingResponse();
        response.setProfileId(profile.getId());
        response.setProfileName(displayName(profile));
        response.setListing(listingResponse);
        return response;
    }

    private String displayName(ProviderProfile profile) {
        String name = userRepository.findById(profile.getUserId()).map(User::getDisplayName).orElse(null);
        return name != null ? name : profile.getBusinessName();
    }

    private Organization requireOrg(User user) {
        return accessHelper.requireOrganization(user);
    }

    private List<ProviderProfile> rosterInScope(User user, Organization org, Long profileId) {
        java.util.Set<Long> accessible = accessHelper.accessibleProfileIds(user);
        return profileRepository.findByOrganizationId(org.getId()).stream()
                .filter(p -> accessible.contains(p.getId()))
                .toList();
    }

    private ProviderProfile requireInRoster(List<ProviderProfile> roster, Long profileId) {
        return roster.stream()
                .filter(p -> p.getId().equals(profileId))
                .findFirst()
                .orElseThrow(() -> new ApiException("Managed profile is not part of this organization", HttpStatus.FORBIDDEN));
    }
}