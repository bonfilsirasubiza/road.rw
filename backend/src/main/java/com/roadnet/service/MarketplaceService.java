package com.roadnet.service;

import com.roadnet.dto.PagedResponse;
import com.roadnet.exception.ApiException;
import com.roadnet.model.ProhibitedKeyword;
import com.roadnet.model.enums.NotificationType;
import com.roadnet.model.provider.AvailabilitySlot;
import com.roadnet.model.provider.Booking;
import com.roadnet.model.provider.BookingStatus;
import com.roadnet.model.provider.Listing;
import com.roadnet.model.provider.ListingStatus;
import com.roadnet.model.provider.ProviderProfile;
import com.roadnet.model.provider.ProviderStatus;
import com.roadnet.model.provider.ProviderVerificationTier;
import com.roadnet.model.provider.ServiceCategory;
import com.roadnet.model.provider.VerificationStatus;
import com.roadnet.repository.ProhibitedKeywordRepository;
import com.roadnet.repository.provider.AvailabilitySlotRepository;
import com.roadnet.repository.provider.BookingRepository;
import com.roadnet.repository.provider.ListingRepository;
import com.roadnet.repository.provider.ProviderProfileRepository;
import com.roadnet.repository.provider.ReviewRepository;
import com.roadnet.repository.provider.VerificationSubmissionRepository;
import com.roadnet.rewards.model.PointsAction;
import com.roadnet.rewards.service.RewardsCoreService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class MarketplaceService {

    private final ListingRepository listingRepository;
    private final ProviderProfileRepository providerRepository;
    private final ReviewRepository reviewRepository;
    private final VerificationSubmissionRepository verificationRepository;
    private final ProhibitedKeywordRepository keywordRepository;
    private final BookingRepository bookingRepository;
    private final AvailabilitySlotRepository slotRepository;
    private final NotificationService notificationService;
    private final MailService mailService;
    private final AuditService auditService;
    private final com.roadnet.rewards.service.RewardsCoreService rewardsCore;

    public MarketplaceService(ListingRepository listingRepository,
                              ProviderProfileRepository providerRepository,
                              ReviewRepository reviewRepository,
                              VerificationSubmissionRepository verificationRepository,
                              ProhibitedKeywordRepository keywordRepository,
                              BookingRepository bookingRepository,
                              AvailabilitySlotRepository slotRepository,
                              NotificationService notificationService,
                              MailService mailService,
                              AuditService auditService,
                              com.roadnet.rewards.service.RewardsCoreService rewardsCore) {
        this.listingRepository = listingRepository;
        this.providerRepository = providerRepository;
        this.reviewRepository = reviewRepository;
        this.verificationRepository = verificationRepository;
        this.keywordRepository = keywordRepository;
        this.bookingRepository = bookingRepository;
        this.slotRepository = slotRepository;
        this.notificationService = notificationService;
        this.mailService = mailService;
        this.auditService = auditService;
        this.rewardsCore = rewardsCore;
    }

    // ===== LISTINGS =====

    public Map<String, Object> pendingListings() {
        List<Listing> listings = listingRepository.findAll().stream()
                .filter(l -> l.getStatus() == ListingStatus.PENDING_APPROVAL)
                .sorted(Comparator.comparing(Listing::getCreatedAt).reversed())
                .limit(100)
                .collect(Collectors.toList());
        List<Map<String, Object>> items = listings.stream().map(this::toListingSummary).toList();
        return Map.of("items", items, "total", listings.size());
    }

    public List<Listing> searchListings(String status, String category, Long providerId, int page, int size) {
        ListingStatus listingStatus = parseEnum(status, ListingStatus.class);
        int safeSize = Math.min(Math.max(size, 1), 100);
        int safePage = Math.max(page, 0);

        List<Listing> all = listingRepository.findAll().stream()
                .filter(l -> listingStatus == null || l.getStatus() == listingStatus)
                .filter(l -> category == null || category.isBlank()
                        || l.getCategory().name().equalsIgnoreCase(category.trim()))
                .filter(l -> providerId == null || providerId.equals(l.getProviderUserId()))
                .sorted(Comparator.comparing(Listing::getCreatedAt).reversed())
                .collect(Collectors.toList());

        int fromIndex = Math.min(safePage * safeSize, all.size());
        int toIndex = Math.min(fromIndex + safeSize, all.size());
        return all.isEmpty() ? List.of() : new ArrayList<>(all.subList(fromIndex, toIndex));
    }

    public long countListingsByStatus(String status) {
        ListingStatus listingStatus = parseEnum(status, ListingStatus.class);
        if (listingStatus == null) {
            return 0;
        }
        return listingRepository.findAll().stream().filter(l -> l.getStatus() == listingStatus).count();
    }

    private static <T extends Enum<T>> T parseEnum(String value, Class<T> enumType) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return Enum.valueOf(enumType, value.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    @Transactional
    public Map<String, Object> approveListing(Long adminId, Long listingId, String ip) {
        Listing listing = listingRepository.findById(listingId)
                .orElseThrow(() -> new ApiException("Listing not found", HttpStatus.NOT_FOUND));
        if (listing.getStatus() != ListingStatus.PENDING_APPROVAL) {
            throw new ApiException("Listing is not in PENDING_APPROVAL status", HttpStatus.BAD_REQUEST);
        }
        listing.setStatus(ListingStatus.LIVE);
        listing.setRejectionReason(null);
        listingRepository.save(listing);
        auditService.record(adminId, "LISTING_APPROVE", "LISTING", String.valueOf(listingId), null,
                Map.of("title", listing.getTitle()), ip);
        return Map.of("status", "approved", "listingId", listingId);
    }

    @Transactional
    public Map<String, Object> rejectListing(Long adminId, Long listingId, String reason, String ip) {
        Listing listing = listingRepository.findById(listingId)
                .orElseThrow(() -> new ApiException("Listing not found", HttpStatus.NOT_FOUND));
        if (listing.getStatus() != ListingStatus.PENDING_APPROVAL) {
            throw new ApiException("Listing is not in PENDING_APPROVAL status", HttpStatus.BAD_REQUEST);
        }
        listing.setStatus(ListingStatus.REJECTED);
        listing.setRejectionReason(reason == null ? "" : reason);
        listingRepository.save(listing);
        auditService.record(adminId, "LISTING_REJECT", "LISTING", String.valueOf(listingId), null,
                Map.of("title", listing.getTitle(), "reason", reason != null ? reason : ""), ip);
        return Map.of("status", "rejected", "listingId", listingId);
    }

    @Transactional
    public Map<String, Object> suspendListing(Long adminId, Long listingId, String ip) {
        Listing listing = listingRepository.findById(listingId)
                .orElseThrow(() -> new ApiException("Listing not found", HttpStatus.NOT_FOUND));
        listing.setPaused(true);
        listingRepository.save(listing);
        auditService.record(adminId, "LISTING_SUSPEND", "LISTING", String.valueOf(listingId), null,
                Map.of("title", listing.getTitle()), ip);
        return Map.of("status", "suspended", "listingId", listingId);
    }

    // ===== PROVIDERS =====

    public List<ProviderProfile> listProviders(String status) {
        ProviderStatus providerStatus = parseEnum(status, ProviderStatus.class);
        return providerRepository.findAll().stream()
                .filter(p -> providerStatus == null || p.getStatus() == providerStatus)
                .sorted(Comparator.comparing(ProviderProfile::getCreatedAt).reversed())
                .collect(Collectors.toList());
    }

    public ProviderProfile getProvider(Long id) {
        return providerRepository.findById(id)
                .orElseThrow(() -> new ApiException("Provider not found", HttpStatus.NOT_FOUND));
    }

    public Map<String, Object> providerPerformance(Long providerId) {
        ProviderProfile provider = getProvider(providerId);
        Long userId = provider.getUserId();

        long totalListings = listingRepository.findAll().stream()
                .filter(l -> userId.equals(l.getProviderUserId())).count();
        long liveListings = listingRepository.findAll().stream()
                .filter(l -> userId.equals(l.getProviderUserId()) && l.getStatus() == ListingStatus.LIVE).count();
        long completedBookings = bookingRepository.findAll().stream()
                .filter(b -> userId.equals(b.getProviderUserId()) && b.getStatus() == BookingStatus.COMPLETED).count();
        long decidedBookings = bookingRepository.findAll().stream()
                .filter(b -> userId.equals(b.getProviderUserId())
                        && (b.getStatus() == BookingStatus.REQUESTED
                        || b.getStatus() == BookingStatus.CONFIRMED
                        || b.getStatus() == BookingStatus.DECLINED
                        || b.getStatus() == BookingStatus.COMPLETED
                        || b.getStatus() == BookingStatus.CANCELLED)).count();
        double cancellationRate = decidedBookings == 0 ? 0.0
                : bookingRepository.findAll().stream()
                        .filter(b -> userId.equals(b.getProviderUserId()) && b.getStatus() == BookingStatus.CANCELLED)
                        .count() / (double) decidedBookings;

        double rating = reviewRepository.findByProviderUserIdOrderByCreatedAtDesc(userId).stream()
                .mapToDouble(com.roadnet.model.provider.Review::getRating)
                .average().orElse(0.0);

        return Map.of(
                "providerId", providerId,
                "rating", Math.round(rating * 100.0) / 100.0,
                "completedBookings", completedBookings,
                "cancellationRate", cancellationRate,
                "verificationStatus", provider.getStatus().name(),
                "totalListings", totalListings,
                "liveListings", liveListings
        );
    }

    @Transactional
    public Map<String, Object> verifyProvider(Long adminId, Long providerId, String ip) {
        ProviderProfile provider = getProvider(providerId);
        verificationRepository.findByProviderProfileIdOrderBySubmittedAtDesc(providerId).stream()
                .filter(s -> s.getStatus() == VerificationStatus.PENDING)
                .forEach(s -> {
                    s.setStatus(VerificationStatus.APPROVED);
                    verificationRepository.save(s);
                });
        provider.setStatus(ProviderStatus.ACTIVE);
        if (provider.getVerificationLevel() == null
                || provider.getVerificationLevel().ordinal() < ProviderVerificationTier.IDENTITY_VERIFIED.ordinal()) {
            provider.setVerificationLevel(ProviderVerificationTier.IDENTITY_VERIFIED);
        }
        providerRepository.save(provider);
        rewardsCore.award(provider.getUserId(), PointsAction.IDENTITY_VERIFIED,
                "PROVIDER_IDENTITY", providerId, PointsAction.IDENTITY_VERIFIED.getValue(),
                "Identity approved on provider profile");
        rewardsCore.referrerIdentityCredit(provider.getUserId());
        auditService.record(adminId, "PROVIDER_VERIFY", "PROVIDER_PROFILE", String.valueOf(providerId), null,
                Map.of("userId", provider.getUserId()), ip);
        return Map.of("status", "verified", "providerId", providerId);
    }

    @Transactional
    public Map<String, Object> rejectProvider(Long adminId, Long providerId, String ip) {
        ProviderProfile provider = getProvider(providerId);
        verificationRepository.findByProviderProfileIdOrderBySubmittedAtDesc(providerId).stream()
                .filter(s -> s.getStatus() == VerificationStatus.PENDING)
                .forEach(s -> {
                    s.setStatus(VerificationStatus.REJECTED);
                    verificationRepository.save(s);
                });
        provider.setStatus(ProviderStatus.REJECTED);
        providerRepository.save(provider);
        auditService.record(adminId, "PROVIDER_REJECT", "PROVIDER_PROFILE", String.valueOf(providerId), null,
                Map.of("userId", provider.getUserId()), ip);
        return Map.of("status", "rejected", "providerId", providerId);
    }

    @Transactional
    public Map<String, Object> suspendProvider(Long adminId, Long providerId, String ip) {
        ProviderProfile provider = getProvider(providerId);
        provider.setStatus(ProviderStatus.SUSPENDED);
        providerRepository.save(provider);
        auditService.record(adminId, "PROVIDER_SUSPEND", "PROVIDER_PROFILE", String.valueOf(providerId), null,
                Map.of("userId", provider.getUserId()), ip);
        return Map.of("status", "suspended", "providerId", providerId);
    }

    @Transactional
    public Map<String, Object> reinstateProvider(Long adminId, Long providerId, String ip) {
        ProviderProfile provider = getProvider(providerId);
        provider.setStatus(ProviderStatus.ACTIVE);
        providerRepository.save(provider);
        auditService.record(adminId, "PROVIDER_REINSTATE", "PROVIDER_PROFILE", String.valueOf(providerId), null,
                Map.of("userId", provider.getUserId()), ip);
        return Map.of("status", "reinstated", "providerId", providerId);
    }

    // ===== CATEGORIES =====

    public List<ServiceCategory> listCategories() {
        return List.of(ServiceCategory.values());
    }

    // ===== PROHIBITED KEYWORDS =====

    public List<ProhibitedKeyword> listKeywords() {
        return keywordRepository.findAll();
    }

    @Transactional
    public ProhibitedKeyword createKeyword(String keyword) {
        if (keyword == null || keyword.isBlank()) {
            throw new ApiException("Keyword cannot be empty", HttpStatus.BAD_REQUEST);
        }
        if (keywordRepository.findByKeyword(keyword.trim()).isPresent()) {
            throw new ApiException("Keyword already exists", HttpStatus.CONFLICT);
        }
        return keywordRepository.save(new ProhibitedKeyword(keyword.trim()));
    }

    @Transactional
    public void deleteKeyword(Long id) {
        keywordRepository.deleteById(id);
    }

    // ===== BOOKINGS =====

    public PagedResponse<Map<String, Object>> searchBookings(String status, Long providerUserId, Long customerUserId, int page, int size) {
        BookingStatus bookingStatus = parseEnum(status, BookingStatus.class);
        int safeSize = Math.min(Math.max(size, 1), 100);
        int safePage = Math.max(page, 0);

        List<Booking> all = bookingRepository.findAll().stream()
                .filter(b -> bookingStatus == null || b.getStatus() == bookingStatus)
                .filter(b -> providerUserId == null || providerUserId.equals(b.getProviderUserId()))
                .filter(b -> customerUserId == null || customerUserId.equals(b.getClientUserId()))
                .sorted(Comparator.comparing(Booking::getCreatedAt).reversed())
                .collect(Collectors.toList());

        int fromIndex = Math.min(safePage * safeSize, all.size());
        int toIndex = Math.min(fromIndex + safeSize, all.size());
        List<Booking> pageItems = all.isEmpty() ? List.of() : new ArrayList<>(all.subList(fromIndex, toIndex));
        List<Map<String, Object>> items = pageItems.stream().map(this::toBookingSummary).toList();
        int pages = safeSize == 0 ? 0 : (int) Math.ceil(all.size() / (double) safeSize);
        return new PagedResponse<>(items, all.size(), pages, safePage, safeSize,
                safePage == 0 || all.isEmpty(), safePage >= pages - 1);
    }

    public Booking getBooking(Long id) {
        return bookingRepository.findById(id)
                .orElseThrow(() -> new ApiException("Booking not found", HttpStatus.NOT_FOUND));
    }

    @Transactional
    public Map<String, Object> cancelBooking(Long adminId, Long bookingId, String reason, String ip) {
        Booking b = getBooking(bookingId);
        if (b.getStatus() == BookingStatus.CANCELLED || b.getStatus() == BookingStatus.COMPLETED) {
            throw new ApiException("Booking already cancelled/completed", HttpStatus.BAD_REQUEST);
        }
        b.setStatus(BookingStatus.CANCELLED);
        bookingRepository.save(b);
        unlockSlot(b.getSlotId());
        String refC = b.getReference() != null ? b.getReference() : "";
        auditService.record(adminId, "BOOKING_CANCEL", "BOOKING", String.valueOf(bookingId), null,
                Map.of("reference", refC, "reason", reason != null ? reason : ""), ip);
        return Map.of("status", "cancelled", "bookingId", bookingId);
    }

    @Transactional
    public Map<String, Object> approveBooking(Long adminId, Long bookingId, String ip) {
        Booking b = getBooking(bookingId);
        if (b.getStatus() != BookingStatus.PENDING_ADMIN_REVIEW) {
            throw new ApiException("Only bookings pending admin review can be approved", HttpStatus.CONFLICT);
        }
        AvailabilitySlot slot = requireSlot(b.getSlotId());
        if (slot.isLocked() && slot.getBookingReference() != null
                && !slot.getBookingReference().equals(b.getReference())) {
            throw new ApiException("This time slot is held by another booking", HttpStatus.CONFLICT);
        }
        b.setStatus(BookingStatus.CONFIRMED);
        bookingRepository.save(b);
        slot.setLocked(true);
        slot.setBookingReference(b.getReference());
        slotRepository.save(slot);
        String ref = b.getReference() != null ? b.getReference() : "";
        notificationService.createNotification(b.getProviderUserId(), NotificationType.BOOKING_CONFIRMED,
                "Guest booking confirmed",
                "Guest booking " + ref + " was approved by ROAD.rw and is now confirmed.",
                b.getId());
        emailGuestDecision(b, true, null);
        auditService.record(adminId, "BOOKING_APPROVE", "BOOKING", String.valueOf(bookingId),
                null, Map.of("reference", ref), ip);
        return Map.of("status", "approved", "bookingId", bookingId, "reference", ref);
    }

    @Transactional
    public Map<String, Object> rejectBooking(Long adminId, Long bookingId, String reason, String ip) {
        Booking b = getBooking(bookingId);
        if (b.getStatus() != BookingStatus.PENDING_ADMIN_REVIEW) {
            throw new ApiException("Only bookings pending admin review can be rejected", HttpStatus.CONFLICT);
        }
        b.setStatus(BookingStatus.REJECTED);
        bookingRepository.save(b);
        unlockSlot(b.getSlotId());
        String ref = b.getReference() != null ? b.getReference() : "";
        emailGuestDecision(b, false, reason);
        auditService.record(adminId, "BOOKING_REJECT", "BOOKING", String.valueOf(bookingId),
                null, Map.of("reference", ref, "reason", reason != null ? reason : ""), ip);
        return Map.of("status", "rejected", "bookingId", bookingId, "reference", ref);
    }

    private AvailabilitySlot requireSlot(Long slotId) {
        return slotRepository.findById(slotId)
                .orElseThrow(() -> new ApiException("Slot not found", HttpStatus.NOT_FOUND));
    }

    private void unlockSlot(Long slotId) {
        slotRepository.findById(slotId).ifPresent(slot -> {
            if (slot.isLocked()) {
                slot.setLocked(false);
                slot.setBookingReference(null);
                slotRepository.save(slot);
            }
        });
    }

    private void emailGuestDecision(Booking b, boolean approved, String reason) {
        if (b.isGuest() && b.getGuestEmail() != null && !b.getGuestEmail().isBlank()) {
            String listingTitle = listingRepository.findById(b.getListingId())
                    .map(Listing::getTitle).orElse("your booking");
            String ref = b.getReference() != null ? b.getReference() : "";
            String subject = approved ? "ROAD.rw — Booking confirmed " + ref : "ROAD.rw — Booking declined " + ref;
            String lead = approved
                    ? "Good news, " + b.getGuestName() + "! Your guest booking is confirmed."
                    : "We're sorry, " + b.getGuestName() + " — your guest booking was declined.";
            String body = approved
                    ? "<p style=\"font-size:15px;line-height:1.6;color:#475569;margin:0;font-family:'DM Serif Display',Georgia,Cambria,serif;\">" +
                            "Your booking <strong>" + ref + "</strong> for <strong>" + escapeProp(listingTitle) + "</strong> has been approved " +
                            "(" + b.getGuests() + " guest" + (b.getGuests() == 1 ? "" : "s") + "). See you there!</p>"
                    : "<p style=\"font-size:15px;line-height:1.6;color:#475569;margin:0;font-family:'DM Serif Display',Georgia,Cambria,serif;\">" +
                            "Your guest booking <strong>" + ref + "</strong> for <strong>" + escapeProp(listingTitle) + "</strong> was declined" +
                            (reason != null && !reason.isBlank()
                                    ? " for the following reason: <em>" + escapeProp(reason) + "</em>." : ".") + "</p>";
            mailService.sendNotification(b.getGuestEmail(), subject, lead, body);
        }
    }

    private static String escapeProp(String value) {
        if (value == null) {
            return "";
        }
        return value.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
                .replace("\"", "&quot;").replace("'", "&#39;");
    }

    @Transactional
    public Map<String, Object> flagNoshow(Long adminId, Long bookingId, String reason, String ip) {
        Booking b = getBooking(bookingId);
        String refF = b.getReference() != null ? b.getReference() : "";
        auditService.record(adminId, "BOOKING_FLAG_NOSHOW", "BOOKING", String.valueOf(bookingId), null,
                Map.of("reference", refF, "reason", reason != null ? reason : ""), ip);
        return Map.of("status", "flagged", "bookingId", bookingId);
    }

    public Map<String, Object> bookingSummary() {
        List<Booking> all = bookingRepository.findAll();
        Map<String, Object> byStatus = new LinkedHashMap<>();
        for (BookingStatus status : BookingStatus.values()) {
            byStatus.put(status.name(), all.stream().filter(b -> b.getStatus() == status).count());
        }
        byStatus.put("total", (long) all.size());
        return byStatus;
    }

    // ===== MAPPERS =====

    private Map<String, Object> toListingSummary(Listing l) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", l.getId());
        m.put("providerUserId", l.getProviderUserId());
        m.put("title", l.getTitle());
        m.put("category", l.getCategory() == null ? null : l.getCategory().name());
        m.put("price", l.getPrice());
        m.put("currency", l.getCurrency());
        m.put("durationMinutes", l.getDurationMinutes());
        m.put("location", l.getLocationName());
        m.put("status", l.getStatus().name());
        m.put("paused", l.isPaused());
        m.put("rejectionReason", l.getRejectionReason());
        m.put("createdAt", l.getCreatedAt());
        return m;
    }

    private Map<String, Object> toBookingSummary(Booking b) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", b.getId());
        m.put("reference", b.getReference());
        m.put("clientUserId", b.getClientUserId());
        m.put("providerUserId", b.getProviderUserId());
        m.put("listingId", b.getListingId());
        m.put("slotId", b.getSlotId());
        m.put("status", b.getStatus().name());
        m.put("guests", b.getGuests());
        m.put("note", b.getNote());
        m.put("isGuest", b.isGuest());
        m.put("guestName", b.getGuestName());
        m.put("guestEmail", b.getGuestEmail());
        m.put("guestPhone", b.getGuestPhone());
        m.put("createdAt", b.getCreatedAt());
        listingRepository.findById(b.getListingId()).ifPresent(l -> m.put("listingTitle", l.getTitle()));
        slotRepository.findById(b.getSlotId()).ifPresent(s ->
                m.put("slotStart", s.getStartTime() == null ? null : s.getStartTime().toString()));
        providerRepository.findByUserId(b.getProviderUserId()).ifPresent(p -> m.put("providerName", p.getBusinessName()));
        return m;
    }
}