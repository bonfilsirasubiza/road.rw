package com.roadnet.repository;

import com.roadnet.model.UserSubscription;
import com.roadnet.model.enums.UserSubscriptionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface UserSubscriptionRepository extends JpaRepository<UserSubscription, Long> {
    List<UserSubscription> findByUserIdOrderByStartedAtDesc(Long userId);
    List<UserSubscription> findByStatusOrderByStartedAtDesc(UserSubscriptionStatus status);
    List<UserSubscription> findAllByOrderByStartedAtDesc();
    long countByStatus(UserSubscriptionStatus status);

    /**
     * Single-query eligibility lookup for a batch of users. Used to avoid an
     * N+1 when rendering Discover, which needs the Road Manager tick for every
     * candidate on the page.
     */
    @Query("select s.userId from UserSubscription s " +
           "where s.userId in :userIds " +
           "and s.status = com.roadnet.model.enums.UserSubscriptionStatus.ACTIVE " +
           "and s.source is not null and upper(s.source) <> 'FREE'")
    List<Long> findRoadManagerEligibleUserIds(@Param("userIds") List<Long> userIds);
}
