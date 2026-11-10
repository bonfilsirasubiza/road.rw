package com.roadnet.repository;

import com.roadnet.model.MatchRecord;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MatchRecordRepository extends JpaRepository<MatchRecord, Long> {
    List<MatchRecord> findTop20ByOrderByCreatedAtDesc();
    Optional<MatchRecord> findByUserAIdAndUserBId(Long userAId, Long userBId);
    Optional<MatchRecord> findByUserBIdAndUserAId(Long userBId, Long userAId);
    long countByCreatedAtAfter(java.time.LocalDateTime after);
}
