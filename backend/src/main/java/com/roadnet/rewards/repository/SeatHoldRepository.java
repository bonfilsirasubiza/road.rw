package com.roadnet.rewards.repository;

import com.roadnet.rewards.model.SeatHold;
import com.roadnet.rewards.model.SeatHoldStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface SeatHoldRepository extends JpaRepository<SeatHold, Long> {

    /** Capacity check: how many seats are reserved by live (ACTIVE, unexpired) holds. */
    long countByEvent_IdAndStatusAndExpiresAtAfter(Long eventId, SeatHoldStatus status, LocalDateTime after);

    /** A member's own live hold, excluded from their own capacity check so holding a seat never blocks them. */
    long countByEvent_IdAndUser_IdAndStatusAndExpiresAtAfter(Long eventId, Long userId, SeatHoldStatus status, LocalDateTime after);

    Optional<SeatHold> findFirstByEvent_IdAndUser_IdAndStatus(Long eventId, Long userId, SeatHoldStatus status);

    List<SeatHold> findByUser_IdAndStatus(Long userId, SeatHoldStatus status);

    /** Expired-but-still-ACTIVE holds, used by the expiry sweep. */
    List<SeatHold> findByStatusAndExpiresAtBefore(SeatHoldStatus status, LocalDateTime before);
}
