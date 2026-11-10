package com.roadnet.repository;

import com.roadnet.model.FriendRequest;
import com.roadnet.model.enums.RequestStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface FriendRequestRepository extends JpaRepository<FriendRequest, Long> {

    Optional<FriendRequest> findFirstBySenderIdAndRecipientIdAndStatus(
            Long senderId, Long recipientId, RequestStatus status);

    Optional<FriendRequest> findFirstBySenderIdAndRecipientIdOrderByCreatedAtDesc(
            Long senderId, Long recipientId);

    Optional<FriendRequest> findFirstByRecipientIdAndSenderIdAndStatus(
            Long recipientId, Long senderId, RequestStatus status);

    List<FriendRequest> findBySenderIdOrderByCreatedAtDesc(Long senderId);

    List<FriendRequest> findByRecipientIdOrderByCreatedAtDesc(Long recipientId);

    @Query("""
            select r from FriendRequest r
            where r.status = com.roadnet.model.enums.RequestStatus.PENDING
              and r.expiresAt is not null
              and r.expiresAt <= :now
            """)
    List<FriendRequest> findExpiredPending(@Param("now") LocalDateTime now);

    @Query("""
            select r from FriendRequest r
            where r.status = com.roadnet.model.enums.RequestStatus.PENDING
              and (r.senderId = :userId or r.recipientId = :userId)
            order by r.createdAt desc
            """)
    List<FriendRequest> findPendingForUser(@Param("userId") Long userId);
}
