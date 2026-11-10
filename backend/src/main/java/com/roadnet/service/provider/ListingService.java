package com.roadnet.service.provider;

import com.roadnet.dto.provider.AvailabilityReplaceRequest;
import com.roadnet.dto.provider.AvailabilityRequest;
import com.roadnet.dto.provider.AvailabilitySlotResponse;
import com.roadnet.dto.provider.AvailabilityReplaceRequest;
import com.roadnet.dto.provider.AvailabilityRequest;
import com.roadnet.dto.provider.AvailabilitySlotResponse;
import com.roadnet.dto.provider.ListingRequest;
import com.roadnet.dto.provider.ListingResponse;
import com.roadnet.dto.provider.RecurringSlotRequest;
import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.model.provider.AvailabilitySlot;
import com.roadnet.model.provider.BookingStatus;
import com.roadnet.model.provider.Listing;
import com.roadnet.model.provider.ListingStatus;
import com.roadnet.model.provider.ProviderProfile;
import com.roadnet.model.provider.ProviderStatus;
import com.roadnet.repository.provider.AvailabilitySlotRepository;
import com.roadnet.repository.provider.BookingRepository;
import com.roadnet.repository.provider.ListingRepository;
import com.roadnet.repository.provider.ProviderProfileRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;

@Service
public class ListingService {

    private final ListingRepository listingRepository;
    private final AvailabilitySlotRepository slotRepository;
    private final ProviderProfileRepository profileRepository;
    private final BookingRepository bookingRepository;
    private final ListingMapper mapper;

    public ListingService(ListingRepository listingRepository,
                          AvailabilitySlotRepository slotRepository,
                          ProviderProfileRepository profileRepository,
                          BookingRepository bookingRepository,
                          ListingMapper mapper) {
        this.listingRepository = listingRepository;
        this.slotRepository = slotRepository;
        this.profileRepository = profileRepository;
        this.bookingRepository = bookingRepository;
        this.mapper = mapper;
    }

    @Transactional
    public ListingResponse create(User user, ListingRequest request) {
        requireActiveProvider(user);
        validateRequest(request);
        Listing listing = new Listing();
        listing.setProviderUserId(user.getId());
        listing.setStatus(ListingStatus.PENDING_APPROVAL);
        mapper.apply(listing, request);
        return toResponse(listingRepository.save(listing));
    }

    @Transactional(readOnly = true)
    public List<ListingResponse> listMine(User user) {
        return listingRepository.findByProviderUserIdOrderByUpdatedAtDesc(user.getId())
                .stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public ListingResponse getOne(User user, Long id) {
        Listing listing = requireOwned(user, id);
        return toResponse(listing);
    }

    @Transactional
    public ListingResponse update(User user, Long id, ListingRequest request) {
        requireActiveProvider(user);
        Listing listing = requireOwned(user, id);
        rejectIfNotEditable(listing);
        validateRequest(request);
        mapper.apply(listing, request);
        listing.setStatus(ListingStatus.PENDING_APPROVAL);
        return toResponse(listingRepository.save(listing));
    }

    private void validateRequest(ListingRequest request) {
        if (request == null) {
            throw new ApiException("Listing request body is required", HttpStatus.BAD_REQUEST);
        }
        if (request.getTitle() == null || request.getTitle().isBlank()) {
            throw new ApiException("Title is required", HttpStatus.BAD_REQUEST);
        }
        if (request.getCategory() == null) {
            throw new ApiException("Category is required", HttpStatus.BAD_REQUEST);
        }
        if (request.getPrice() == null) {
            throw new ApiException("Price is required", HttpStatus.BAD_REQUEST);
        }
    }

    @Transactional
    public ListingResponse pause(User user, Long id, boolean paused) {
        Listing listing = requireOwned(user, id);
        if (listing.getStatus() != ListingStatus.LIVE && listing.getStatus() != ListingStatus.PENDING_APPROVAL) {
            throw new ApiException("Only approved or pending listings can be paused", HttpStatus.CONFLICT);
        }
        listing.setPaused(paused);
        return toResponse(listingRepository.save(listing));
    }

    @Transactional
    public ListingResponse archive(User user, Long id) {
        Listing listing = requireOwned(user, id);
        listing.setStatus(ListingStatus.ARCHIVED);
        listing.setPaused(true);
        return toResponse(listingRepository.save(listing));
    }

    @Transactional
    public AvailabilitySlotResponse addSlot(User user, AvailabilityRequest request) {
        Listing listing = requireOwned(user, request.getListingId());
        if (slotRepository.existsByListingIdAndStartTime(listing.getId(), request.getStartTime())) {
            throw new ApiException("A slot at this time already exists for this listing", HttpStatus.CONFLICT);
        }
        AvailabilitySlot slot = new AvailabilitySlot();
        slot.setListingId(listing.getId());
        slot.setProviderUserId(user.getId());
        slot.setStartTime(request.getStartTime());
        slot.setDurationMinutes(request.getDurationMinutes() <= 0 ? 60 : request.getDurationMinutes());
        slot.setLocked(false);
        return toSlotResponse(slotRepository.save(slot));
    }

    @Transactional
    public List<AvailabilitySlotResponse> replaceSlots(User user, Long listingId, AvailabilityReplaceRequest request) {
        Listing listing = requireOwned(user, listingId);
        List<AvailabilitySlot> existing = slotRepository.findByListingIdOrderByStartTimeAsc(listing.getId());
        for (AvailabilitySlot slot : existing) {
            if (slot.isLocked()) {
                continue;
            }
            slotRepository.delete(slot);
        }
        for (AvailabilityRequest r : request.getSlots()) {
            if (!slotRepository.existsByListingIdAndStartTime(listing.getId(), r.getStartTime())) {
                AvailabilitySlot slot = new AvailabilitySlot();
                slot.setListingId(listing.getId());
                slot.setProviderUserId(user.getId());
                slot.setStartTime(r.getStartTime());
                slot.setDurationMinutes(r.getDurationMinutes() <= 0 ? 60 : r.getDurationMinutes());
                slot.setLocked(false);
                slotRepository.save(slot);
            }
        }
        return listSlots(user, listingId);
    }

    @Transactional(readOnly = true)
    public List<AvailabilitySlotResponse> listSlots(User user, Long listingId) {
        requireOwned(user, listingId);
        return slotRepository.findByListingIdOrderByStartTimeAsc(listingId)
                .stream().map(this::toSlotResponse).toList();
    }

    public void deleteSlot(User user, Long slotId) {
        AvailabilitySlot slot = slotRepository.findById(slotId)
                .orElseThrow(() -> new ApiException("Slot not found", HttpStatus.NOT_FOUND));
        if (!slot.getProviderUserId().equals(user.getId())) {
            throw new ApiException("Forbidden", HttpStatus.FORBIDDEN);
        }
        if (slot.isLocked()) {
            throw new ApiException("Cannot delete a slot locked by a booking", HttpStatus.CONFLICT);
        }
        slotRepository.delete(slot);
    }

    @Transactional(readOnly = true)
    public List<AvailabilitySlotResponse> listSlotsForUser(User user) {
        return slotRepository.findByProviderUserIdOrderByStartTimeAsc(user.getId())
                .stream().map(this::toSlotResponse).toList();
    }

    /**
     * Bulk-generates weekly recurring slots for a listing. The provider specifies
     * a weekday (ISO 1=Mon..7=Sun), a base start time, optional extra start hours,
     * a duration, and how many weeks ahead to schedule. Existing slots that already
     * match a generated start instant + duration are skipped, avoiding duplicates.
     * dst/zone handling: times are treated as UTC (the provider portal's reference
     * clock) for determinism; providers can still fine-tune via single add/delete.
     */
    @Transactional
    public List<AvailabilitySlotResponse> createRecurringSlots(User user, Long listingId, RecurringSlotRequest request) {
        Listing listing = requireOwned(user, listingId);
        if (request.getDurationMinutes() == null || request.getDurationMinutes() < 15) {
            throw new ApiException("durationMinutes must be at least 15", HttpStatus.BAD_REQUEST);
        }
        List<Integer> hours = new ArrayList<>();
        if (request.getStartHour() != null) {
            hours.add(request.getStartHour());
        }
        if (request.getStartHours() != null) {
            for (Integer h : request.getStartHours()) {
                if (h != null && h >= 0 && h <= 23 && !hours.contains(h)) {
                    hours.add(h);
                }
            }
        }
        if (hours.isEmpty()) {
            throw new ApiException("Provide startHour or startHours", HttpStatus.BAD_REQUEST);
        }

        int startMinute = request.getStartMinute() == null ? 0 : request.getStartMinute();
        int weeks = request.getWeeksAhead() == null ? 4 : Math.max(1, Math.min(26, request.getWeeksAhead()));
        DayOfWeek target = DayOfWeek.of(request.getDayOfWeek());

        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        LocalDate nextTarget = today;
        while (nextTarget.getDayOfWeek() != target) {
            nextTarget = nextTarget.plusDays(1);
        }

        List<AvailabilitySlotResponse> created = new ArrayList<>();
        for (int w = 0; w < weeks; w++) {
            LocalDate date = nextTarget.plusWeeks(w);
            for (Integer hour : hours) {
                Instant start = LocalDateTime.of(date, LocalTime.of(hour, startMinute))
                        .toInstant(ZoneOffset.UTC);
                boolean exists = slotRepository.findByListingIdOrderByStartTimeAsc(listing.getId()).stream()
                        .anyMatch(s -> s.getStartTime().equals(start)
                                && s.getDurationMinutes() == request.getDurationMinutes());
                if (exists) {
                    continue;
                }
                AvailabilitySlot slot = new AvailabilitySlot();
                slot.setListingId(listing.getId());
                slot.setProviderUserId(user.getId());
                slot.setStartTime(start);
                slot.setDurationMinutes(request.getDurationMinutes());
                slot.setLocked(false);
                created.add(toSlotResponse(slotRepository.save(slot)));
            }
        }
        return created;
    }

    private ListingResponse toResponse(Listing listing) {
        long blocked = slotRepository.countByListingIdAndLocked(listing.getId(), true);
        long available = slotRepository.findByListingIdOrderByStartTimeAsc(listing.getId()).stream()
                .filter(s -> !s.isLocked())
                .count();
        BigDecimal earned = BigDecimal.ZERO;
        if (listing.getPrice() != null) {
            long completed = bookingRepository.findByProviderUserIdAndStatus(listing.getProviderUserId(), BookingStatus.COMPLETED)
                    .stream()
                    .filter(b -> b.getListingId().equals(listing.getId()))
                    .count();
            earned = listing.getPrice().multiply(BigDecimal.valueOf(completed));
        }
        return mapper.toResponse(listing, available, blocked, earned);
    }

    private AvailabilitySlotResponse toSlotResponse(AvailabilitySlot slot) {
        AvailabilitySlotResponse response = new AvailabilitySlotResponse();
        response.setId(slot.getId());
        response.setListingId(slot.getListingId());
        response.setStartTime(slot.getStartTime().toString());
        response.setDurationMinutes(slot.getDurationMinutes());
        response.setLocked(slot.isLocked());
        response.setBookingReference(slot.getBookingReference());
        return response;
    }

    private Listing requireOwned(User user, Long id) {
        Listing listing = listingRepository.findById(id)
                .orElseThrow(() -> new ApiException("Listing not found", HttpStatus.NOT_FOUND));
        if (!listing.getProviderUserId().equals(user.getId())) {
            throw new ApiException("Forbidden", HttpStatus.FORBIDDEN);
        }
        return listing;
    }

    private void requireActiveProvider(User user) {
        ProviderProfile profile = profileRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ApiException(
                        "Complete provider onboarding before managing listings", HttpStatus.CONFLICT));
        if (profile.getStatus() != ProviderStatus.ACTIVE) {
            throw new ApiException(
                    "Provider must be verified before publishing listings", HttpStatus.CONFLICT);
        }
    }

    private void rejectIfNotEditable(Listing listing) {
        if (listing.getStatus() == ListingStatus.REJECTED) {
            throw new ApiException(
                    "Rejected listing must be recreated or resubmitted; reason: "
                            + (listing.getRejectionReason() == null ? "unspecified" : listing.getRejectionReason()),
                    HttpStatus.CONFLICT);
        }
    }
}