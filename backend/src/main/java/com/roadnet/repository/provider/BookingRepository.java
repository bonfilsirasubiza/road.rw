package com.roadnet.repository.provider;

import com.roadnet.model.provider.Booking;
import com.roadnet.model.provider.BookingStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    List<Booking> findByProviderUserIdOrderByCreatedAtDesc(Long providerUserId);

    List<Booking> findByProviderUserIdAndStatusOrderByCreatedAtDesc(Long providerUserId, BookingStatus status);

    List<Booking> findByProviderUserIdAndStatus(Long providerUserId, BookingStatus status);

    List<Booking> findByClientUserIdOrderByCreatedAtDesc(Long clientUserId);

    List<Booking> findByClientUserIdAndStatusOrderByCreatedAtDesc(Long clientUserId, BookingStatus status);

    boolean existsBySlotIdAndStatusIn(Long slotId, List<BookingStatus> statuses);

    long countByProviderUserIdAndStatus(Long providerUserId, BookingStatus status);
}