package com.roadnet.service;

import com.roadnet.dto.GuestBookingRequest;
import com.roadnet.exception.ApiException;
import com.roadnet.model.enums.NotificationType;
import com.roadnet.model.provider.AvailabilitySlot;
import com.roadnet.model.provider.Booking;
import com.roadnet.model.provider.BookingStatus;
import com.roadnet.model.provider.Listing;
import com.roadnet.model.provider.ListingStatus;
import com.roadnet.repository.provider.AvailabilitySlotRepository;
import com.roadnet.repository.provider.BookingRepository;
import com.roadnet.repository.provider.ListingRepository;
import com.roadnet.service.trust.RateLimiterService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

/**
 * Guest bookings created from the public landing page without a ROAD.rw
 * account. A guest request is created as {@code PENDING_ADMIN_REVIEW}, its
 * availability slot is locked immediately to prevent double-booking, and an
 * admin then approves (CONFIRMED) or rejects (REJECTED, slot released).
 */
@Service
public class GuestBookingService {

    private static final DateTimeFormatter SLOT_FORMAT =
            DateTimeFormatter.ofPattern("EEE, d MMM yyyy 'at' HH:mm", Locale.ENGLISH);

    private final BookingRepository bookingRepository;
    private final ListingRepository listingRepository;
    private final AvailabilitySlotRepository slotRepository;
    private final NotificationService notificationService;
    private final RateLimiterService rateLimiter;

    public GuestBookingService(BookingRepository bookingRepository,
                               ListingRepository listingRepository,
                               AvailabilitySlotRepository slotRepository,
                               NotificationService notificationService,
                               RateLimiterService rateLimiter) {
        this.bookingRepository = bookingRepository;
        this.listingRepository = listingRepository;
        this.slotRepository = slotRepository;
        this.notificationService = notificationService;
        this.rateLimiter = rateLimiter;
    }

    @Transactional
    public Map<String, Object> request(GuestBookingRequest request) {
        if (request.getGuests() <= 0) {
            throw new ApiException("Guests must be at least 1", HttpStatus.BAD_REQUEST);
        }
        String emailKey = request.getGuestEmail() == null ? "anon" : request.getGuestEmail().trim().toLowerCase();
        if (!rateLimiter.tryConsume(emailKey, "guest-booking")) {
            throw new ApiException("Too many booking requests. Please try again later.", HttpStatus.TOO_MANY_REQUESTS);
        }

        Listing listing = listingRepository.findById(request.getListingId())
                .orElseThrow(() -> new ApiException("Listing not found", HttpStatus.NOT_FOUND));
        if (listing.getStatus() != ListingStatus.LIVE || listing.isPaused()) {
            throw new ApiException("Listing is not bookable", HttpStatus.CONFLICT);
        }

        AvailabilitySlot slot = slotRepository.findById(request.getSlotId())
                .orElseThrow(() -> new ApiException("Slot not found", HttpStatus.NOT_FOUND));
        if (!slot.getListingId().equals(listing.getId())) {
            throw new ApiException("Slot does not belong to this listing", HttpStatus.BAD_REQUEST);
        }
        if (slot.isLocked()) {
            throw new ApiException("This time slot is no longer available", HttpStatus.CONFLICT);
        }

        Booking booking = new Booking();
        booking.setProviderUserId(listing.getProviderUserId());
        booking.setClientUserId(null);
        booking.setListingId(listing.getId());
        booking.setSlotId(slot.getId());
        booking.setGuests(request.getGuests());
        booking.setNote(request.getNote());
        booking.setGuest(true);
        booking.setGuestName(request.getGuestName());
        booking.setGuestEmail(request.getGuestEmail());
        booking.setGuestPhone(request.getGuestPhone());
        booking.setStatus(BookingStatus.PENDING_ADMIN_REVIEW);
        Booking saved = bookingRepository.save(booking);

        slot.setLocked(true);
        slot.setBookingReference(saved.getReference());
        slotRepository.save(slot);

        notificationService.createNotification(
                listing.getProviderUserId(),
                NotificationType.BOOKING_REQUESTED,
                "New Guest Booking Request",
                "A guest requested '" + listing.getTitle() + "' for " + formatSlot(slot.getStartTime()) + ". Awaiting admin approval.",
                saved.getId()
        );

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("id", saved.getId());
        out.put("reference", saved.getReference());
        out.put("status", BookingStatus.PENDING_ADMIN_REVIEW.name());
        out.put("listingId", listing.getId());
        out.put("listingTitle", listing.getTitle());
        out.put("slotId", slot.getId());
        out.put("slotStart", slot.getStartTime() == null ? null : slot.getStartTime().toString());
        out.put("guests", booking.getGuests());
        out.put("email", booking.getGuestEmail());
        return out;
    }

    static String formatSlot(java.time.Instant start) {
        if (start == null) {
            return "the requested time slot";
        }
        return SLOT_FORMAT.format(start.atZone(ZoneId.systemDefault()));
    }
}