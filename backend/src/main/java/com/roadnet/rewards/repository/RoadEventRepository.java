package com.roadnet.rewards.repository;

import com.roadnet.rewards.model.EventCategory;
import com.roadnet.rewards.model.RoadEvent;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

import java.util.List;
import java.util.Optional;

public interface RoadEventRepository extends JpaRepository<RoadEvent, Long> {

    /**
     * Row-locked read ({@code SELECT ... FOR UPDATE}) used by the booking capacity
     * check so concurrent seat holds / bookings serialise instead of both passing
     * a stale count and overselling the last seat.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<RoadEvent> findWithLockById(Long id);

    List<RoadEvent> findByActiveTrueOrderByStartsAtAsc();

    List<RoadEvent> findByActiveTrueAndCityIgnoreCaseOrderByStartsAtAsc(String city);

    List<RoadEvent> findByActiveTrueAndCategoryOrderByStartsAtAsc(EventCategory category);

    Optional<RoadEvent> findByTitle(String title);

    /** Used to resolve a sample/mock event slug to the durable Road Event created on first use. */
    Optional<RoadEvent> findByQrSecret(String qrSecret);

    long countByActiveTrue();
}