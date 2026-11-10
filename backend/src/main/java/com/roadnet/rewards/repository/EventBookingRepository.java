package com.roadnet.rewards.repository;

import com.roadnet.rewards.model.EventBooking;
import com.roadnet.rewards.model.EventBookingStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface EventBookingRepository extends JpaRepository<EventBooking, Long> {

    Optional<EventBooking> findByEvent_IdAndUser_Id(Long eventId, Long userId);

    List<EventBooking> findByUser_IdOrderByCreatedAtDesc(Long userId);

    List<EventBooking> findByEvent_Id(Long eventId);

    long countByEvent_Id(Long eventId);

    long countByStatus(EventBookingStatus status);

    long countByUser_Id(Long userId);
}