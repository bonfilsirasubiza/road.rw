package com.roadnet.repository;

import com.roadnet.model.VerificationAttempt;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface VerificationAttemptRepository extends JpaRepository<VerificationAttempt, Long> {

    List<VerificationAttempt> findByUserIdOrderByCreatedAtDesc(Long userId);

    @Query("SELECT COUNT(a) FROM VerificationAttempt a WHERE a.userId = :userId AND a.createdAt >= :since")
    long countByUserIdSince(@Param("userId") Long userId, @Param("since") LocalDateTime since);

    List<VerificationAttempt> findByIdNumberHashOrderByCreatedAtDesc(String idNumberHash);
}
