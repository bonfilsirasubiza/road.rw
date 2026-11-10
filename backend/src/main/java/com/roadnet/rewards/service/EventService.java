package com.roadnet.rewards.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.model.enums.TransactionStatus;
import com.roadnet.model.enums.VerificationLevel;
import com.roadnet.model.organization.Organization;
import com.roadnet.repository.UserRepository;
import com.roadnet.rewards.model.BoostType;
import com.roadnet.rewards.model.EventBooking;
import com.roadnet.rewards.model.EventBookingStatus;
import com.roadnet.rewards.model.EventCategory;
import com.roadnet.rewards.model.PointsAction;
import com.roadnet.rewards.model.RoadEvent;
import com.roadnet.rewards.model.RoadStatus;
import com.roadnet.rewards.model.SponsorLevel;
import com.roadnet.rewards.model.WalletLedgerEntry;
import com.roadnet.rewards.model.WalletLedgerKind;
import com.roadnet.rewards.model.SeatHoldStatus;
import com.roadnet.rewards.repository.EventBookingRepository;
import com.roadnet.rewards.repository.SeatHoldRepository;
import com.roadnet.rewards.repository.RoadEventRepository;
import com.roadnet.rewards.repository.WalletLedgerEntryRepository;
import com.roadnet.service.AccessFormulaService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

/**
 * Road Events + bookings + offline QR check-in (ROAD-NET-STRATEGY-DOC §3, §8).
 * Attendance is proven by QR scan at the venue; each attendance grants +20 Road Points.
 */
@Service
public class EventService {

    private final UserRepository userRepository;
    private final RoadEventRepository eventRepository;
    private final EventBookingRepository bookingRepository;
    private final WalletLedgerEntryRepository ledgerRepository;
    private final RewardsCoreService core;
    private final AccessFormulaService accessFormula;
    private final SeatHoldRepository holdRepository;

    public EventService(UserRepository userRepository,
                        RoadEventRepository eventRepository,
                        EventBookingRepository bookingRepository,
                        WalletLedgerEntryRepository ledgerRepository,
                        RewardsCoreService core,
                        AccessFormulaService accessFormula,
                        SeatHoldRepository holdRepository) {
        this.userRepository = userRepository;
        this.eventRepository = eventRepository;
        this.bookingRepository = bookingRepository;
        this.ledgerRepository = ledgerRepository;
        this.core = core;
        this.accessFormula = accessFormula;
        this.holdRepository = holdRepository;
    }

    private static final int EVENT_POINTS = 20;
    private static final int BRING_FRIEND_POINTS = 15;
    private static final int CHALLENGE_POINTS = 10;

    /** Prefix the catalogue's static fallback uses for event ids when the live feed is empty. */
    private static final String SAMPLE_EVENT_PREFIX = "sample-event-";

    /** Status-driven event discount (STRATEGY §6/§10: Social 5%, Adventurer 10%, Influencer 15%, Road Star 20%). */
    public static int discountPercentFor(User user) {
        RoadStatus s = RoadStatus.forPoints(user.getPointsBalance());
        switch (s) {
            case SOCIAL: return 5;
            case ADVENTURER: return 10;
            case INFLUENCER: return 15;
            case ROAD_STAR: return 20;
            default: return 0;
        }
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> list(Long viewerId, EventCategory category, String city) {
        List<RoadEvent> events = category != null
                ? eventRepository.findByActiveTrueAndCategoryOrderByStartsAtAsc(category)
                : (city != null && !city.isBlank()
                        ? eventRepository.findByActiveTrueAndCityIgnoreCaseOrderByStartsAtAsc(city)
                        : eventRepository.findByActiveTrueOrderByStartsAtAsc());
        // `active` only means "not unpublished" — it does not mean "not over".
        // Ordering by startsAt ascending therefore put the oldest finished
        // experiences at the top of a list the UI labels "Upcoming events", and
        // the member had to scroll past every past event to reach a bookable
        // one. Filtering after the fetch rather than in the repository keeps all
        // three query variants on one code path; `detail` still resolves a past
        // event, which a booking link needs.
        LocalDateTime now = LocalDateTime.now();
        List<Map<String, Object>> rows = new ArrayList<>();
        for (RoadEvent e : events) {
            if (e.getStartsAt() != null && e.getStartsAt().isBefore(now)) {
                continue;
            }
            rows.add(eventRow(e, viewerId));
        }
        return rows;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> detail(Long viewerId, Long eventId) {
        RoadEvent e = eventRepository.findById(eventId)
                .filter(RoadEvent::isActive)
                .orElseThrow(() -> new ApiException("Event not found", HttpStatus.NOT_FOUND));
        return eventRow(e, viewerId);
    }

    /**
     * Resolve an event identifier that may be either a persisted numeric id or a
     * sample/mock slug produced by the catalogue's offline fallback.
     *
     * <p>The events grid keeps a static catalogue for when the live feed is
     * unreachable; those cards carry ids like {@code sample-event-rooftop-mixer}.
     * The booking endpoint's {@code Long} path variable could not parse a slug,
     * so submitting such a booking failed at the request boundary with
     * "Invalid value for 'eventId'". A slug is now mapped to a real, durable
     * Road Event — created once on first use and reused thereafter — so the
     * booking, detail, cancel and check-in flows all complete against a single
     * record instead of tripping over the identifier's shape.
     */
    @Transactional
    public Long resolveEventId(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new ApiException("Event not found", HttpStatus.NOT_FOUND);
        }
        String value = raw.trim();
        try {
            return Long.parseLong(value);
        } catch (NumberFormatException notNumeric) {
            if (!value.startsWith(SAMPLE_EVENT_PREFIX)) {
                throw new ApiException("Event not found", HttpStatus.NOT_FOUND);
            }
            return ensureSampleEvent(value).getId();
        }
    }

    private RoadEvent ensureSampleEvent(String slug) {
        // The slug doubles as the unique qrSecret so a retry after a failed
        // request (or a second member booking the same sample card) reuses the
        // same row rather than creating a duplicate fallback event.
        String key = "sample:" + slug;
        return eventRepository.findByQrSecret(key).orElseGet(() -> {
            RoadEvent e = new RoadEvent();
            e.setTitle(sampleTitle(slug));
            e.setDescription("Sample Road Experience shown when the live catalogue is unavailable.");
            e.setCity("Kigali");
            e.setCategory(EventCategory.NETWORKING);
            e.setHostName("ROAD.rw");
            e.setPrice(0);
            e.setCapacity(100);
            LocalDateTime start = LocalDateTime.now().plusDays(14);
            e.setStartsAt(start);
            e.setEndsAt(start.plusHours(3));
            e.setQrSecret(key);
            e.setActive(true);
            return eventRepository.save(e);
        });
    }

    /** "sample-event-rooftop-mixer" -> "Rooftop Mixer". */
    private static String sampleTitle(String slug) {
        String words = slug.substring(SAMPLE_EVENT_PREFIX.length()).replace('-', ' ').trim();
        if (words.isEmpty()) {
            return "Sample Road Experience";
        }
        StringBuilder title = new StringBuilder();
        for (String word : words.split("\\s+")) {
            title.append(Character.toUpperCase(word.charAt(0))).append(word.substring(1)).append(' ');
        }
        return title.toString().trim();
    }

    private Map<String, Object> eventRow(RoadEvent e, Long viewerId) {
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("id", e.getId());
        r.put("title", e.getTitle());
        r.put("description", e.getDescription());
        r.put("category", e.getCategory().name());
        r.put("venue", e.getVenue());
        r.put("city", e.getCity());
        r.put("address", e.getAddress());
        r.put("startsAt", e.getStartsAt());
        r.put("endsAt", e.getEndsAt());
        r.put("capacity", e.getCapacity());
        r.put("bookedCount", bookingRepository.countByEvent_Id(e.getId()));
        r.put("price", e.getPrice());
        r.put("challenge", e.getChallenge());
        r.put("pointsAward", e.getPointsAward());
        r.put("premium", e.isPremium());
        r.put("exclusive", e.isExclusive());
        r.put("vip", e.isVip());
        // Sponsor info
        Organization s = e.getSponsor();
        if (s != null) {
            Map<String, Object> sponsorMap = new LinkedHashMap<>();
            sponsorMap.put("id", s.getId());
            sponsorMap.put("businessName", s.getBusinessName());
            sponsorMap.put("logoUrl", s.getLogoUrl());
            r.put("sponsor", sponsorMap);
            r.put("sponsorLevel", e.getSponsorLevel() != null ? e.getSponsorLevel().name() : null);
        }
        if (viewerId != null) {
            User viewer = userRepository.findById(viewerId).orElse(null);
            r.put("discountPercent", viewer == null ? 0 : discountPercentFor(viewer));
            r.put("discountedPrice", viewer == null ? e.getPrice()
                    : Math.round(e.getPrice() * (100 - discountPercentFor(viewer)) / 100.0));
            r.put("bookedByMe", bookingRepository.findByEvent_IdAndUser_Id(e.getId(), viewerId).isPresent());
        }
        return r;
    }

    @Transactional
    public Map<String, Object> book(Long userId, Long eventId, boolean useWallet, Long broughtFriendId) {
        RoadEvent e = eventRepository.findById(eventId)
                .filter(RoadEvent::isActive)
                .orElseThrow(() -> new ApiException("Event not found", HttpStatus.NOT_FOUND));
        User user = requireUser(userId);
        Optional<EventBooking> existing = bookingRepository.findByEvent_IdAndUser_Id(eventId, userId);
        if (existing.isPresent()) {
            throw new ApiException("You already booked this event", HttpStatus.CONFLICT);
        }
        RoadStatus status = RoadStatus.forPoints(user.getPointsBalance());
        if (e.isPremium()) {
            accessFormula.require(accessFormula.premiumEvents(user.getSubscriptionTier(), status),
                    "Premium events (Gold/Platinum; Plus needs Connector status)");
        }
        if (e.isExclusive() && status.ordinal() < RoadStatus.ADVENTURER.ordinal()) {
            throw new ApiException("This exclusive experience unlocks at 1,000 Road Points (Adventurer status) (STRATEGY §5).",
                    HttpStatus.FORBIDDEN);
        }
        if (e.isVip() && status.ordinal() < RoadStatus.INFLUENCER.ordinal()) {
            throw new ApiException("This Road VIP experience unlocks at 2,500 Road Points (Influencer status) (STRATEGY §5).",
                    HttpStatus.FORBIDDEN);
        }
        // Row-lock the event so concurrent bookings/holds serialise on this
        // capacity check (fixes the check-then-act oversell race), and count live
        // provisional holds as taken — excluding this member's own hold so they
        // can still convert the seat they are already holding.
        eventRepository.findWithLockById(eventId)
                .orElseThrow(() -> new ApiException("Experience not found", HttpStatus.NOT_FOUND));
        LocalDateTime holdNow = LocalDateTime.now();
        long taken = bookingRepository.countByEvent_Id(eventId)
                + holdRepository.countByEvent_IdAndStatusAndExpiresAtAfter(eventId, SeatHoldStatus.ACTIVE, holdNow)
                - holdRepository.countByEvent_IdAndUser_IdAndStatusAndExpiresAtAfter(eventId, userId, SeatHoldStatus.ACTIVE, holdNow);
        if (taken >= e.getCapacity()) {
            throw new ApiException("This event is fully booked", HttpStatus.CONFLICT);
        }
        EventBooking b = new EventBooking();
        b.setEvent(e);
        b.setUser(user);
        b.setStatus(EventBookingStatus.BOOKED);
        // A per-booking ticket, deliberately NOT the event's own check-in
        // secret. These used to be the same string, which made every ticket a
        // copy of the credential that mints attendance: one member showing
        // their booking QR to another (or a screenshot pasted into a chat) was
        // enough for the second person to check themselves in and collect the
        // attendance points without ever being at the venue.
        b.setQrCode(freshSecret());
        if (broughtFriendId != null) {
            User friend = requireUser(broughtFriendId);
            if (friend.getId().equals(userId)) {
                throw new ApiException("You cannot bring yourself", HttpStatus.BAD_REQUEST);
            }
            boolean verified = friend.getVerificationLevel() != null
                    && friend.getVerificationLevel() != VerificationLevel.EMAIL;
            if (!verified) {
                throw new ApiException("The friend must be identity-verified to unlock the bring-a-friend reward (STRATEGY §9)",
                        HttpStatus.BAD_REQUEST);
            }
            b.setBroughtFriend(friend);
        }
        int discount = discountPercentFor(user);
        long listPrice = Math.round(e.getPrice());
        long price = Math.round(e.getPrice() * (100 - discount) / 100.0);
        if (price > 0 && useWallet) {
            if (user.getWalletBalance() < price) {
                throw new ApiException("Insufficient wallet balance (" + user.getWalletBalance()
                        + " RWF) for this experience. The event price is " + price + " RWF" +
                        (discount > 0 ? " (includes " + discount + "% Road Status discount)" : "") + ".", HttpStatus.BAD_REQUEST);
            }
            chargeWallet(user, price, "Road Experience booking: " + e.getTitle());
            b.setAmountPaid(price);
        }
        bookingRepository.save(b);
        // The seat is now a real booking; retire any live hold this member had.
        holdRepository.findFirstByEvent_IdAndUser_IdAndStatus(eventId, userId, SeatHoldStatus.ACTIVE)
                .ifPresent(h -> { h.setStatus(SeatHoldStatus.CONVERTED); holdRepository.save(h); });
        if (price > 0 && useWallet) {
            core.award(userId, PointsAction.EVENT_PURCHASE, "EVENT_PURCHASE", b.getId(), 10,
                    "Purchased a qualifying Road Experience: " + e.getTitle());
        }
        Map<String, Object> out = eventRow(e, userId);
        out.put("bookingQr", b.getQrCode());
        out.put("amountPaid", b.getAmountPaid());
        out.put("listPrice", listPrice);
        out.put("discountPercent", discount);
        out.put("remaining", e.getCapacity() - taken - 1);
        return out;
    }

    private void chargeWallet(User user, long amount, String description) {
        user.setWalletBalance(user.getWalletBalance() - amount);
        userRepository.save(user);
        WalletLedgerEntry debit = new WalletLedgerEntry(user, -amount, user.getWalletBalance(),
                WalletLedgerKind.REDEMPTION, description);
        debit.setStatus(TransactionStatus.COMPLETED);
        ledgerRepository.save(debit);
        core.recomputeBadges(user.getId());
    }

    @Transactional
    public Map<String, Object> cancel(Long userId, Long eventId) {
        EventBooking b = bookingRepository.findByEvent_IdAndUser_Id(eventId, userId)
                .orElseThrow(() -> new ApiException("No booking found", HttpStatus.NOT_FOUND));
        if (b.getStatus() == EventBookingStatus.ATTENDED) {
            throw new ApiException("Attendance already recorded", HttpStatus.CONFLICT);
        }
        if (b.getStatus() != EventBookingStatus.BOOKED) {
            throw new ApiException("Booking is no longer active", HttpStatus.CONFLICT);
        }
        b.setStatus(EventBookingStatus.CANCELLED);
        bookingRepository.save(b);
        return Map.of("status", b.getStatus().name());
    }

/**
     * Records attendance for the calling member.
     *
     * <p>The submitted code is checked against the EVENT's check-in secret — the
     * code displayed at the venue — and never against the caller's booking
     * ticket. Keeping those two values distinct is what makes attendance
     * evidence mean something: the ticket proves the member bought a seat, the
     * event secret proves somebody was physically at the venue. Collapsing them
     * (as an earlier version did) meant possession of your own ticket was
     * sufficient to claim your own attendance.
     */
@Transactional
    public Map<String, Object> checkIn(Long userId, Long eventId, String qrCode) {
        RoadEvent e = eventRepository.findById(eventId)
                .orElseThrow(() -> new ApiException("Event not found", HttpStatus.NOT_FOUND));
        if (qrCode == null || !qrCode.equals(e.getQrSecret())) {
            throw new ApiException("Invalid QR code for this event. Attendance not recorded.", HttpStatus.BAD_REQUEST);
        }
        EventBooking b = bookingRepository.findByEvent_IdAndUser_Id(eventId, userId)
                .orElseThrow(() -> new ApiException("No booking for this event", HttpStatus.NOT_FOUND));
        if (b.getStatus() == EventBookingStatus.ATTENDED) {
            throw new ApiException("Already checked in", HttpStatus.CONFLICT);
        }
        if (b.getStatus() != EventBookingStatus.BOOKED) {
            throw new ApiException("Booking is not active", HttpStatus.CONFLICT);
        }
        b.setStatus(EventBookingStatus.ATTENDED);
        b.setAttendedAt(LocalDateTime.now());
        bookingRepository.save(b);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("status", b.getStatus().name());
        out.put("awarded", EVENT_POINTS);
        core.award(userId, PointsAction.EVENT_ATTENDED, "EVENT", eventId, EVENT_POINTS,
                "Attended " + e.getTitle());
        if (e.getChallenge() != null && !e.getChallenge().isBlank()) {
            out.put("challengeAwarded", CHALLENGE_POINTS);
            core.award(userId, PointsAction.EVENT_CHALLENGE, "EVENT_CHALLENGE", eventId,
                    CHALLENGE_POINTS, "Verified challenge: " + e.getChallenge());
        }
        if (b.getBroughtFriend() != null) {
            out.put("friendAwarded", BRING_FRIEND_POINTS);
            core.award(userId, PointsAction.EVENT_BRING_FRIEND, "EVENT_FRIEND", b.getId(),
                    BRING_FRIEND_POINTS, "Brought " + b.getBroughtFriend().getDisplayName() + " to " + e.getTitle());
        }
        core.grantFreeBoost(userId, BoostType.EVENT);
        return out;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> myEvents(Long userId) {
        List<Map<String, Object>> rows = new ArrayList<>();
        for (EventBooking b : bookingRepository.findByUser_IdOrderByCreatedAtDesc(userId)) {
            RoadEvent e = b.getEvent();
            Map<String, Object> r = new LinkedHashMap<>();
            r.put("eventId", e.getId());
            r.put("title", e.getTitle());
            r.put("city", e.getCity());
            r.put("startsAt", e.getStartsAt());
            r.put("status", b.getStatus().name());
            r.put("attendedAt", b.getAttendedAt());
            r.put("qr", b.getQrCode());
            r.put("amountPaid", b.getAmountPaid());
            r.put("broughtFriend", b.getBroughtFriend() == null ? null : b.getBroughtFriend().getDisplayName());
            r.put("challenge", e.getChallenge());
            rows.add(r);
        }
        return rows;
    }

    /** Convenience for seeding/QR regeneration. */
    public static String freshSecret() {
        return UUID.randomUUID().toString().replace("-", "").substring(0, 8)
                + ThreadLocalRandom.current().nextInt(1000, 10000);
    }

    private User requireUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
    }
}