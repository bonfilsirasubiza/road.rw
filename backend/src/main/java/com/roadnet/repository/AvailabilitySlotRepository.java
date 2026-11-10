package com.roadnet.repository;

import com.roadnet.model.AvailabilitySlot;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface AvailabilitySlotRepository extends JpaRepository<AvailabilitySlot, Long> {

    List<AvailabilitySlot> findByProviderIdOrderBySlotDateAscStartTimeAsc(Long providerId);

    List<AvailabilitySlot> findByProviderIdAndSlotDateBetweenAndStatus(
            Long providerId, LocalDate from, LocalDate to, String status);
}
