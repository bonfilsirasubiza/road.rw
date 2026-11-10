package com.roadnet.service.organization;

import com.roadnet.dto.provider.BookingResponse;
import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.model.organization.Organization;
import com.roadnet.model.provider.AvailabilitySlot;
import com.roadnet.model.provider.Booking;
import com.roadnet.model.provider.BookingStatus;
import com.roadnet.model.provider.ProviderProfile;
import com.roadnet.repository.UserRepository;
import com.roadnet.repository.organization.OrganizationRepository;
import com.roadnet.repository.provider.AvailabilitySlotRepository;
import com.roadnet.repository.provider.BookingRepository;
import com.roadnet.repository.provider.ListingRepository;
import com.roadnet.repository.provider.ProviderProfileRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/**
 * Cross-profile bookings aggregation + on-behalf lifecycle. Reuses the same
 * Booking entity/repository and slot-locking rules as the provider track.
 * Slot locking is scoped per managed profile's provider user id, so a lock on
 * one profile's slot never impacts another profile's slot.
 */
@Service
public class OrganizationBookingsService {

    private final OrganizationRepository organizationRepository;
    private final ProviderProfileRepository profileRepository;
    private final BookingRepository bookingRepository;
    private final ListingRepository listingRepository;
    private final AvailabilitySlotRepository slotRepository;
    private final UserRepository userRepository;
    private final OrganizationAccessHelper accessHelper;

    public OrganizationBookingsService(OrganizationRepository organizationRepository,
                                       ProviderProfileRepository profileRepository,
                                       BookingRepository bookingRepository,
                                       ListingRepository listingRepository,
                                       AvailabilitySlotRepository slotRepository,
                                       UserRepository userRepository,
                                       OrganizationAccessHelper accessHelper) {
        this.organizationRepository = organizationRepository;
        this.profileRepository = profileRepository;
        this.bookingRepository = bookingRepository;
        this.listingRepository = listingRepository;
        this.slotRepository = slotRepository;
        this.userRepository = userRepository;
        this.accessHelper = accessHelper;
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> listAll(User user, Long profileId, String statusFilter) {
        Organization org = accessHelper.requireOrganization(user);
        List<ProviderProfile> roster = rosterInScope(user, org, profileId);
        if (profileId != null) {
            needProfile(roster, profileId);
        }
        BookingStatus status = statusFilter == null || statusFilter.isBlank() ? null : parseStatus(statusFilter);
        List<BookingResponse> result = new ArrayList<>();
        for (ProviderProfile profile : roster) {
            if (profileId != null && !profile.getId().equals(profileId)) {
                continue;
            }
            List<Booking> bookings = status == null
                    ? bookingRepository.findByProviderUserIdOrderByCreatedAtDesc(profile.getUserId())
                    : bookingRepository.findByProviderUserIdAndStatusOrderByCreatedAtDesc(profile.getUserId(), status);
            for (Booking booking : bookings) {
                result.add(toResponse(profile, booking));
            }
        }
        result.sort(Comparator.comparing(BookingResponse::getCreatedAt, Comparator.nullsLast(Comparator.naturalOrder())).reversed());
        return result;
    }

    @Transactional
    public BookingResponse confirm(User user, Long bookingId) {
        Booking booking = requireRosterBooking(user, bookingId);
        Organization org = accessHelper.requireOrganization(user);
        if (booking.getStatus() != BookingStatus.REQUESTED) {
            throw new ApiException("Only requested bookings can be confirmed", HttpStatus.CONFLICT);
        }
        AvailabilitySlot slot = slotRepository.findById(booking.getSlotId())
                .orElseThrow(() -> new ApiException("Slot not found", HttpStatus.NOT_FOUND));
        // Slot locking is scoped to the SAME provider user id (this managed profile).
        boolean doubleBooked = bookingRepository.findByProviderUserIdOrderByCreatedAtDesc(booking.getProviderUserId()).stream()
                .filter(b -> !b.getId().equals(booking.getId()))
                .anyMatch(b -> b.getSlotId().equals(booking.getSlotId())
                        && (b.getStatus() == BookingStatus.REQUESTED || b.getStatus() == BookingStatus.CONFIRMED));
        if (slot.isLocked() || doubleBooked) {
            throw new ApiException("This time slot is no longer available", HttpStatus.CONFLICT);
        }
        booking.setStatus(BookingStatus.CONFIRMED);
        slot.setLocked(true);
        slot.setBookingReference(booking.getReference());
        slotRepository.save(slot);
        ProviderProfile profile = profileFor(org, booking.getProviderUserId());
        return toResponse(profile, bookingRepository.save(booking));
    }

    @Transactional
    public BookingResponse decline(User user, Long bookingId) {
        Booking booking = requireRosterBooking(user, bookingId);
        if (booking.getStatus() != BookingStatus.REQUESTED) {
            throw new ApiException("Only requested bookings can be declined", HttpStatus.CONFLICT);
        }
        Organization org = accessHelper.requireOrganization(user);
        booking.setStatus(BookingStatus.DECLINED);
        ProviderProfile profile = profileFor(org, booking.getProviderUserId());
        return toResponse(profile, bookingRepository.save(booking));
    }

    @Transactional
    public BookingResponse complete(User user, Long bookingId) {
        Booking booking = requireRosterBooking(user, bookingId);
        if (booking.getStatus() != BookingStatus.CONFIRMED) {
            throw new ApiException("Only confirmed bookings can be completed", HttpStatus.CONFLICT);
        }
        Organization org = accessHelper.requireOrganization(user);
        booking.setStatus(BookingStatus.COMPLETED);
        ProviderProfile profile = profileFor(org, booking.getProviderUserId());
        return toResponse(profile, bookingRepository.save(booking));
    }

    /**
     * Places a REQUESTED booking on behalf of a managed profile (client-side
     * simulation for a real client request on that profile's listing), reusing
     * the same Booking entity and slot availability check.
     */
    @Transactional
    public BookingResponse requestOnBehalf(User user, Long profileId,
                                           com.roadnet.dto.organization.BookingOnBehalfRequest request) {
        Organization org = accessHelper.requireOrganization(user);
        accessHelper.requireProfileAccess(user, profileId);
        ProviderProfile profile = needProfile(profileRepository.findByOrganizationId(org.getId()), profileId);
        if (profile.getStatus() != com.roadnet.model.provider.ProviderStatus.ACTIVE) {
            throw new ApiException("Managed profile is not active and cannot accept bookings", HttpStatus.CONFLICT);
        }
        com.roadnet.model.provider.Listing listing = listingRepository.findById(request.getListingId())
                .orElseThrow(() -> new ApiException("Listing not found", HttpStatus.NOT_FOUND));
        if (!listing.getProviderUserId().equals(profile.getUserId())) {
            throw new ApiException("Listing does not belong to this managed profile", HttpStatus.BAD_REQUEST);
        }
        if (listing.getStatus() != com.roadnet.model.provider.ListingStatus.LIVE || listing.isPaused()) {
            throw new ApiException("Listing is not bookable", HttpStatus.CONFLICT);
        }
        AvailabilitySlot slot = slotRepository.findById(request.getSlotId())
                .orElseThrow(() -> new ApiException("Slot not found", HttpStatus.NOT_FOUND));
        if (!slot.getListingId().equals(listing.getId())) {
            throw new ApiException("Slot does not belong to this listing", HttpStatus.BAD_REQUEST);
        }
        if (slot.isLocked()) {
            throw new ApiException("This time slot is already booked", HttpStatus.CONFLICT);
        }
        Booking booking = new Booking();
        booking.setProviderUserId(profile.getUserId());
        booking.setClientUserId(user.getId());
        booking.setListingId(listing.getId());
        booking.setSlotId(slot.getId());
        booking.setGuests(request.getGuests() <= 0 ? 1 : request.getGuests());
        booking.setNote(request.getNote());
        return toResponse(profile, bookingRepository.save(booking));
    }

    private Booking requireRosterBooking(User user, Long bookingId) {
        Organization org = accessHelper.requireOrganization(user);
        java.util.Set<Long> accessible = accessHelper.accessibleProfileIds(user);
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ApiException("Booking not found", HttpStatus.NOT_FOUND));
        boolean inRoster = profileRepository.findByOrganizationId(org.getId()).stream()
                .anyMatch(p -> p.getUserId().equals(booking.getProviderUserId()));
        if (!inRoster) {
            throw new ApiException("Booking does not belong to a managed profile", HttpStatus.FORBIDDEN);
        }
        Long owningProfileId = profileRepository.findByOrganizationId(org.getId()).stream()
                .filter(p -> p.getUserId().equals(booking.getProviderUserId()))
                .map(ProviderProfile::getId).findFirst().orElse(null);
        if (owningProfileId != null && !accessible.contains(owningProfileId)) {
            throw new ApiException("This booking is outside your assigned scope", HttpStatus.FORBIDDEN);
        }
        return booking;
    }

    private ProviderProfile profileFor(Organization org, Long providerUserId) {
        return profileRepository.findByOrganizationId(org.getId()).stream()
                .filter(p -> p.getUserId().equals(providerUserId))
                .findFirst().orElse(null);
    }

    private ProviderProfile needProfile(List<ProviderProfile> roster, Long profileId) {
        return roster.stream().filter(p -> p.getId().equals(profileId))
                .findFirst()
                .orElseThrow(() -> new ApiException("Managed profile is not part of this organization", HttpStatus.FORBIDDEN));
    }

    private BookingResponse toResponse(ProviderProfile profile, Booking booking) {
        BookingResponse response = new BookingResponse();
        response.setId(booking.getId());
        response.setReference(booking.getReference());
        response.setProviderUserId(booking.getProviderUserId());
        response.setClientUserId(booking.getClientUserId());
        response.setProfileId(profile.getId());
        response.setProfileName(profile.getBusinessName());
        response.setListingId(booking.getListingId());
        response.setSlotId(booking.getSlotId());
        response.setStatus(booking.getStatus() == null ? null : booking.getStatus().name());
        response.setGuests(booking.getGuests());
        response.setNote(booking.getNote());
        response.setCreatedAt(booking.getCreatedAt() == null ? null : booking.getCreatedAt().toString());
        if (booking.getClientUserId() != null) {
            userRepository.findById(booking.getClientUserId()).ifPresent(c -> {
                String name = c.getDisplayName();
                if (name == null || name.isBlank()) {
                    name = c.getEmail();
                }
                response.setClientName(name);
            });
        }
        listingRepository.findById(booking.getListingId()).ifPresent(l -> {
            response.setListingTitle(l.getTitle());
            response.setPrice(l.getPrice());
            response.setCurrency(l.getCurrency());
            if (l.getPrice() != null && booking.getStatus() == BookingStatus.COMPLETED) {
                response.setProviderEarned(l.getPrice()
                        .multiply(BigDecimal.valueOf(0.90))
                        .setScale(2, RoundingMode.HALF_UP));
            }
        });
        slotRepository.findById(booking.getSlotId()).ifPresent(s ->
                response.setSlotStart(s.getStartTime() == null ? null : s.getStartTime().toString()));
        return response;
    }

    private BookingStatus parseStatus(String raw) {
        try {
            return BookingStatus.valueOf(raw.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new ApiException("Invalid booking status: " + raw, HttpStatus.BAD_REQUEST);
        }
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
}