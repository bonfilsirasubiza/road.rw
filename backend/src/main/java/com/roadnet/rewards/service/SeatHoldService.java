package com.roadnet.rewards.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.repository.UserRepository;
import com.roadnet.rewards.model.RoadEvent;
import com.roadnet.rewards.model.SeatHold;
import com.roadnet.rewards.model.SeatHoldStatus;
import com.roadnet.rewards.repository.EventBookingRepository;
import com.roadnet.rewards.repository.RoadEventRepository;
import com.roadnet.rewards.repository.SeatHoldRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Provisional seat holds for the activity booking wizard (Step 1).
 *
 * Picking a date/time slot reserves one seat for {@value #HOLD_MINUTES} minutes
 * before checkout. The whole check-and-insert runs inside a transaction that
 * first takes a {@code SELECT ... FOR UPDATE} row-lock on the event, so two
 * members racing for the last seat serialise: the second sees the first's hold
 * and is told it is full rather than both being allowed to pay. A member's own
 * live hold is excluded from the capacity count, so holding a seat never blocks
 * the holder from converting it.
 */
@Service
public class SeatHoldService {

    static final int HOLD_MINUTES = 10;

    private final UserRepository userRepository;
    private final RoadEventRepository eventRepository;
    private final EventBookingRepository bookingRepository;
    private final SeatHoldRepository holdRepository;

    public SeatHoldService(UserRepository userRepository,
                           RoadEventRepository eventRepository,
                           EventBookingRepository bookingRepository,
                           SeatHoldRepository holdRepository) {
        this.userRepository = userRepository;
        this.eventRepository = eventRepository;
        this.bookingRepository = bookingRepository;
        this.holdRepository = holdRepository;
    }

    @Transactional
    public Map<String, Object> createHold(Long userId, Long eventId) {
        RoadEvent event = eventRepository.findWithLockById(eventId)
                .orElseThrow(() -> new ApiException("Experience not found", HttpStatus.NOT_FOUND));
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException("Member not found", HttpStatus.NOT_FOUND));
        LocalDateTime now = LocalDateTime.now();

        if (bookingRepository.findByEvent_IdAndUser_Id(eventId, userId).isPresent()) {
            throw new ApiException("You already booked this event", HttpStatus.CONFLICT);
        }

        long taken = bookingRepository.countByEvent_Id(eventId)
                + holdRepository.countByEvent_IdAndStatusAndExpiresAtAfter(eventId, SeatHoldStatus.ACTIVE, now)
                - holdRepository.countByEvent_IdAndUser_IdAndStatusAndExpiresAtAfter(eventId, userId, SeatHoldStatus.ACTIVE, now);
        if (taken >= event.getCapacity()) {
            throw new ApiException("This event is fully booked", HttpStatus.CONFLICT);
        }

        // Refresh rather than stack: one live hold per member per event.
        SeatHold hold = holdRepository
                .findFirstByEvent_IdAndUser_IdAndStatus(eventId, userId, SeatHoldStatus.ACTIVE)
                .orElseGet(SeatHold::new);
        hold.setEvent(event);
        hold.setUser(user);
        hold.setHeldAt(now);
        hold.setExpiresAt(now.plusMinutes(HOLD_MINUTES));
        hold.setStatus(SeatHoldStatus.ACTIVE);
        if (hold.getCreatedAt() == null) {
            hold.setCreatedAt(now);
        }
        holdRepository.save(hold);

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("holdId", hold.getId());
        out.put("eventId", eventId);
        out.put("expiresAt", hold.getExpiresAt());
        out.put("holdMinutes", HOLD_MINUTES);
        out.put("remainingSeats", Math.max(0, event.getCapacity() - taken));
        return out;
    }

    @Transactional
    public void releaseHold(Long userId, Long holdId) {
        SeatHold hold = holdRepository.findById(holdId)
                .orElseThrow(() -> new ApiException("Seat hold not found", HttpStatus.NOT_FOUND));
        if (!hold.getUser().getId().equals(userId)) {
            throw new ApiException("This seat hold belongs to another member", HttpStatus.FORBIDDEN);
        }
        if (hold.getStatus() == SeatHoldStatus.ACTIVE) {
            hold.setStatus(SeatHoldStatus.RELEASED);
            holdRepository.save(hold);
        }
    }

    /** Expiry sweep: flip stale ACTIVE holds to EXPIRED so their seats return to inventory. */
    @Transactional
    public int expireStaleHolds() {
        LocalDateTime now = LocalDateTime.now();
        var stale = holdRepository.findByStatusAndExpiresAtBefore(SeatHoldStatus.ACTIVE, now);
        for (SeatHold hold : stale) {
            hold.setStatus(SeatHoldStatus.EXPIRED);
        }
        holdRepository.saveAll(stale);
        return stale.size();
    }
}
