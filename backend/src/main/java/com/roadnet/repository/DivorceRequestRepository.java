package com.roadnet.repository;

import com.roadnet.model.DivorceRequest;
import com.roadnet.model.enums.DivorceRequestStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface DivorceRequestRepository extends JpaRepository<DivorceRequest, Long> {

    /**
     * Row-locked read used by every state transition (accept, cancel, and the
     * scheduler's auto-accept). Two concurrent transitions on the same request
     * would otherwise both read {@code PENDING}, both dissolve the connection and
     * both fire notifications; the lock serialises them so only the first wins
     * and the second sees the resolved status.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select d from DivorceRequest d where d.id = :id")
    Optional<DivorceRequest> findByIdForUpdate(@Param("id") Long id);

    /** The one request a connection may currently have open, if any. */
    Optional<DivorceRequest> findFirstByConnectionIdAndStatusOrderByCreatedAtDesc(
            Long connectionId, DivorceRequestStatus status);

    /** Oldest request first, so a sweep resolves them in deadline order. */
    List<DivorceRequest> findByStatusAndDeadlineAtBeforeOrderByDeadlineAtAsc(
            DivorceRequestStatus status, java.time.LocalDateTime now);

    /** Latest request on a connection — what the chat UI renders on open. */
    Optional<DivorceRequest> findTopByConnectionIdOrderByCreatedAtDesc(Long connectionId);

    @Query("""
            select d from DivorceRequest d
            where d.status = com.roadnet.model.enums.DivorceRequestStatus.PENDING
              and (d.initiatorUserId = :userId or d.respondentUserId = :userId)
            order by d.createdAt desc
            """)
    List<DivorceRequest> findPendingForUser(@Param("userId") Long userId);
}
