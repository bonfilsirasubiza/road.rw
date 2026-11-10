package com.roadnet.repository.provider;

import com.roadnet.model.provider.AvailabilitySlot;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;

@Repository("providerAvailabilitySlotRepository")
public interface AvailabilitySlotRepository extends JpaRepository<AvailabilitySlot, Long> {

    List<AvailabilitySlot> findByListingIdOrderByStartTimeAsc(Long listingId);

    List<AvailabilitySlot> findByProviderUserIdOrderByStartTimeAsc(Long providerUserId);

    boolean existsByListingIdAndStartTime(Long listingId, Instant startTime);

    long countByListingIdAndLocked(Long listingId, boolean locked);
}