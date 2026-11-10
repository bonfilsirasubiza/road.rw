package com.roadnet.repository;

import com.roadnet.model.IntroductionRequest;
import com.roadnet.model.enums.RequestStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface IntroductionRequestRepository extends JpaRepository<IntroductionRequest, Long> {

    List<IntroductionRequest> findByRecipientId(Long recipientId);

    List<IntroductionRequest> findBySenderId(Long senderId);

    List<IntroductionRequest> findBySenderIdAndDeletedBySenderFalseOrderByCreatedAtDesc(Long senderId);

    List<IntroductionRequest> findByRecipientIdAndDeletedByRecipientFalseOrderByCreatedAtDesc(Long recipientId);

    Optional<IntroductionRequest> findBySenderIdAndRecipientIdAndStatus(Long senderId, Long recipientId, RequestStatus status);

    Optional<IntroductionRequest> findBySenderIdAndRecipientIdAndStatusAndDeletedBySenderFalse(Long senderId, Long recipientId, RequestStatus status);

    Optional<IntroductionRequest> findBySenderIdAndRecipientIdAndStatusAndDeletedByRecipientFalse(Long senderId, Long recipientId, RequestStatus status);

    List<IntroductionRequest> findByRecipientIdAndStatus(Long recipientId, RequestStatus status);

    List<IntroductionRequest> findBySenderIdAndStatus(Long senderId, RequestStatus status);

    List<IntroductionRequest> findByRecipientIdAndStatusAndDeletedByRecipientFalse(Long recipientId, RequestStatus status);

    List<IntroductionRequest> findBySenderIdAndStatusAndDeletedBySenderFalse(Long senderId, RequestStatus status);

    boolean existsBySenderIdAndRecipientIdAndStatus(Long senderId, Long recipientId, RequestStatus status);

    long countBySenderIdAndStatus(Long senderId, RequestStatus status);

    long countBySenderIdAndCreatedAtAfter(Long senderId, LocalDateTime since);

    long countByRecipientIdAndStatusAndDeletedByRecipientFalse(Long recipientId, RequestStatus status);

    /**
     * Pending introductions whose 7-day window has elapsed. Consumed by the
     * expiry sweep job and by the lazy on-read sweep.
     */
    @Query("""
            select r from IntroductionRequest r
            where r.status = com.roadnet.model.enums.RequestStatus.PENDING
              and r.expiresAt is not null
              and r.expiresAt <= :now
            """)
    List<IntroductionRequest> findExpiredPending(@Param("now") LocalDateTime now);

    long countByStatus(RequestStatus status);
}
