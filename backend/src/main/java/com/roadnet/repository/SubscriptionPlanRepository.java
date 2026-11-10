package com.roadnet.repository;

import com.roadnet.model.SubscriptionPlan;
import com.roadnet.model.enums.SubscriptionPlanTier;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SubscriptionPlanRepository extends JpaRepository<SubscriptionPlan, Long> {
    Optional<SubscriptionPlan> findByTier(SubscriptionPlanTier tier);
    List<SubscriptionPlan> findAllByActiveTrue();
}
