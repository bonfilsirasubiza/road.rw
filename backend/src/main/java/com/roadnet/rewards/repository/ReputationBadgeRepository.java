package com.roadnet.rewards.repository;

import com.roadnet.rewards.model.BadgeType;
import com.roadnet.rewards.model.ReputationBadge;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ReputationBadgeRepository extends JpaRepository<ReputationBadge, Long> {

    List<ReputationBadge> findByUser_IdOrderByBadgeTypeAsc(Long userId);

    /** Batch read for Discover/Profile pages: one query for the whole card grid. */
    List<ReputationBadge> findByUser_IdIn(Collection<Long> userIds);

    Optional<ReputationBadge> findByUser_IdAndBadgeType(Long userId, BadgeType badgeType);

    long countByBadgeType(BadgeType badgeType);
}