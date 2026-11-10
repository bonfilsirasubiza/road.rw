package com.roadnet.service.provider;

import com.roadnet.dto.provider.BookingRequest;
import com.roadnet.dto.provider.BookingResponse;
import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.model.provider.AvailabilitySlot;
import com.roadnet.model.provider.Booking;
import com.roadnet.model.provider.BookingStatus;
import com.roadnet.model.provider.Listing;
import com.roadnet.model.provider.ListingStatus;
import com.roadnet.model.enums.NotificationType;
import com.roadnet.repository.provider.AvailabilitySlotRepository;
import com.roadnet.repository.provider.BookingRepository;
import com.roadnet.repository.provider.ListingRepository;
import com.roadnet.repository.UserRepository;
import com.roadnet.service.NotificationService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Service
public class BookingService {

    private final BookingRepository bookingRepository;
    private final ListingRepository listingRepository;
    private final AvailabilitySlotRepository slotRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    public BookingService(BookingRepository bookingRepository,
                          ListingRepository listingRepository,
                          AvailabilitySlotRepository slotRepository,
                          UserRepository userRepository,
                          NotificationService notificationService) {
        this.bookingRepository = bookingRepository;
        this.listingRepository = listingRepository;
        this.slotRepository = slotRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> listMine(User user, String statusFilter) {
        List<Booking> bookings;
        if (statusFilter == null || statusFilter.isBlank()) {
            bookings = bookingRepository.findByProviderUserIdOrderByCreatedAtDesc(user.getId());
        } else {
            BookingStatus status = parseStatus(statusFilter);
            bookings = bookingRepository.findByProviderUserIdAndStatusOrderByCreatedAtDesc(user.getId(), status);
        }
        return bookings.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public BookingResponse getOne(User user, Long id) {
        Booking booking = requireOwned(user, id);
        return toResponse(booking);
    }

    @Transactional
    public BookingResponse confirm(User user, Long id) {
        Booking booking = requireOwned(user, id);
        if (booking.getStatus() != BookingStatus.REQUESTED) {
            throw new ApiException("Only requested bookings can be confirmed", HttpStatus.CONFLICT);
        }
        AvailabilitySlot slot = requireSlot(booking.getSlotId());
        boolean doubleBooked = bookingRepository.findByProviderUserIdOrderByCreatedAtDesc(user.getId()).stream()
                .filter(b -> !b.getId().equals(id))
                .anyMatch(b -> b.getSlotId().equals(booking.getSlotId())
                        && b.getStatus() == BookingStatus.CONFIRMED);
        if (slot.isLocked() || doubleBooked) {
            throw new ApiException("This time slot is no longer available", HttpStatus.CONFLICT);
        }
        booking.setStatus(BookingStatus.CONFIRMED);
        slot.setLocked(true);
        slot.setBookingReference(booking.getReference());
        slotRepository.save(slot);
        Booking saved = bookingRepository.save(booking);
        notifyClient(booking, NotificationType.BOOKING_CONFIRMED, "Booking Confirmed",
                "Your booking " + booking.getReference() + " has been confirmed.");
        return toResponse(saved);
    }

    @Transactional
    public BookingResponse decline(User user, Long id) {
        Booking booking = requireOwned(user, id);
        if (booking.getStatus() != BookingStatus.REQUESTED) {
            throw new ApiException("Only requested bookings can be declined", HttpStatus.CONFLICT);
        }
        booking.setStatus(BookingStatus.DECLINED);
        Booking saved = bookingRepository.save(booking);
        notifyClient(booking, NotificationType.BOOKING_DECLINED, "Booking Declined",
                "Your booking " + booking.getReference() + " was declined by the provider.");
        return toResponse(saved);
    }

    @Transactional
    public BookingResponse complete(User user, Long id) {
        Booking booking = requireOwned(user, id);
        if (booking.getStatus() != BookingStatus.CONFIRMED) {
            throw new ApiException("Only confirmed bookings can be completed", HttpStatus.CONFLICT);
        }
        booking.setStatus(BookingStatus.COMPLETED);
        Booking saved = bookingRepository.save(booking);
        notifyClient(booking, NotificationType.BOOKING_COMPLETED, "Booking Completed",
                "Your booking " + booking.getReference() + " has been completed. Thank you!");
        return toResponse(saved);
    }

    @Transactional
    public BookingResponse requestAsClient(User client, BookingRequest request) {
        if (request.getGuests() <= 0) {
            throw new ApiException("Guests must be at least 1", HttpStatus.BAD_REQUEST);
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
            throw new ApiException("This time slot is already booked", HttpStatus.CONFLICT);
        }
        Booking booking = new Booking();
        booking.setProviderUserId(listing.getProviderUserId());
        booking.setClientUserId(client.getId());
        booking.setListingId(listing.getId());
        booking.setSlotId(slot.getId());
        booking.setGuests(request.getGuests());
        booking.setNote(request.getNote());
        Booking saved = bookingRepository.save(booking);
        notificationService.createNotification(
                listing.getProviderUserId(),
                NotificationType.BOOKING_REQUESTED,
                "New Booking Request",
                "You received a booking request for " + listing.getTitle() + ".",
                saved.getId()
        );
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> listMineAsClient(User client, String statusFilter) {
        List<Booking> bookings;
        if (statusFilter == null || statusFilter.isBlank()) {
            bookings = bookingRepository.findByClientUserIdOrderByCreatedAtDesc(client.getId());
        } else {
            BookingStatus status = parseStatus(statusFilter);
            bookings = bookingRepository.findByClientUserIdAndStatusOrderByCreatedAtDesc(client.getId(), status);
        }
        return bookings.stream().map(this::toResponse).toList();
    }

    @Transactional
    public BookingResponse cancelAsClient(User client, Long id) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new ApiException("Booking not found", HttpStatus.NOT_FOUND));
        if (!booking.getClientUserId().equals(client.getId())) {
            throw new ApiException("Forbidden", HttpStatus.FORBIDDEN);
        }
        if (booking.getStatus() != BookingStatus.REQUESTED) {
            throw new ApiException("Only requested bookings can be cancelled", HttpStatus.CONFLICT);
        }
        booking.setStatus(BookingStatus.CANCELLED);
        return toResponse(bookingRepository.save(booking));
    }

    /**
     * Temporary client-simulation stub (provider track only). The real client
     * track creates REQUESTED bookings via its own endpoints; this creates a
     * booking on the calling provider's listing so the provider lifecycle can
     * be exercised and verified in isolation. REJECTED/paused listings cannot
     * be booked.
     */
    @Transactional
    public BookingResponse simulateClientRequest(User user, BookingRequest request) {
        Listing listing = listingRepository.findById(request.getListingId())
                .orElseThrow(() -> new ApiException("Listing not found", HttpStatus.NOT_FOUND));
        if (!listing.getProviderUserId().equals(user.getId())) {
            throw new ApiException("Forbidden", HttpStatus.FORBIDDEN);
        }
        if (listing.getStatus() != ListingStatus.LIVE || listing.isPaused()) {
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
        booking.setProviderUserId(user.getId());
        booking.setClientUserId(user.getId());
        booking.setListingId(listing.getId());
        booking.setSlotId(slot.getId());
        booking.setGuests(request.getGuests() <= 0 ? 1 : request.getGuests());
        booking.setNote(request.getNote());
        return toResponse(bookingRepository.save(booking));
    }

    private BookingResponse toResponse(Booking booking) {
        BookingResponse response = new BookingResponse();
        response.setId(booking.getId());
        response.setReference(booking.getReference());
        response.setProviderUserId(booking.getProviderUserId());
        response.setClientUserId(booking.getClientUserId());
        response.setListingId(booking.getListingId());
        response.setSlotId(booking.getSlotId());
        response.setStatus(booking.getStatus() == null ? null : booking.getStatus().name());
        response.setGuests(booking.getGuests());
        response.setGuest(booking.isGuest());
        response.setGuestPhone(booking.getGuestPhone());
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
        } else if (booking.isGuest()) {
            response.setClientName(booking.getGuestName());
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

    private Booking requireOwned(User user, Long id) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new ApiException("Booking not found", HttpStatus.NOT_FOUND));
        if (!booking.getProviderUserId().equals(user.getId())) {
            throw new ApiException("Forbidden", HttpStatus.FORBIDDEN);
        }
        return booking;
    }

    private AvailabilitySlot requireSlot(Long slotId) {
        return slotRepository.findById(slotId)
                .orElseThrow(() -> new ApiException("Slot not found", HttpStatus.NOT_FOUND));
    }

    private BookingStatus parseStatus(String raw) {
        try {
            return BookingStatus.valueOf(raw.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new ApiException("Invalid booking status: " + raw, HttpStatus.BAD_REQUEST);
        }
    }

    private void notifyClient(Booking booking, NotificationType type, String title, String message) {
        if (booking.getClientUserId() == null) {
            return;
        }
        notificationService.createNotification(booking.getClientUserId(), type, title, message, booking.getId());
    }
}