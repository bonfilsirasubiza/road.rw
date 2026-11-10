package com.roadnet.repository;

import com.roadnet.model.ConnectionClosureRequest;
import com.roadnet.model.enums.ConnectionClosureStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ConnectionClosureRequestRepository
        extends JpaRepository<ConnectionClosureRequest, Long> {

    Optional<ConnectionClosureRequest> findFirstByConnectionIdAndStatusOrderByCreatedAtDesc(
            Long connectionId, ConnectionClosureStatus status);

    List<ConnectionClosureRequest> findByConnectionIdOrderByCreatedAtDesc(Long connectionId);

    @Query("""
            select r from ConnectionClosureRequest r
            where r.status = com.roadnet.model.enums.ConnectionClosureStatus.PENDING
              and (r.requesterId = :userId or r.recipientId = :userId)
            order by r.createdAt desc
            """)
    List<ConnectionClosureRequest> findPendingForUser(@Param("userId") Long userId);
}
