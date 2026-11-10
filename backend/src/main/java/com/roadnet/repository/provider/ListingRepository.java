package com.roadnet.repository.provider;

import com.roadnet.model.provider.Listing;
import com.roadnet.model.provider.ListingStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ListingRepository extends JpaRepository<Listing, Long> {

    List<Listing> findByProviderUserIdOrderByUpdatedAtDesc(Long providerUserId);

    List<Listing> findByProviderUserIdAndStatus(Long providerUserId, ListingStatus status);

    long countByProviderUserIdAndStatus(Long providerUserId, ListingStatus status);
}