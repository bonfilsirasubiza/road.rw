package com.roadnet.repository.provider;

import com.roadnet.model.provider.Payout;
import com.roadnet.model.provider.PayoutStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository("providerPayoutRepository")
public interface PayoutRepository extends JpaRepository<Payout, Long> {

    List<Payout> findByProviderUserIdOrderByRequestedAtDesc(Long providerUserId);

    Optional<Payout> findByProviderPayoutId(String providerPayoutId);
}