package com.roadnet.repository;

import com.roadnet.model.VerificationRecord;
import com.roadnet.model.enums.VerificationLevel;
import com.roadnet.model.enums.VerificationRequestStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface VerificationRecordRepository extends JpaRepository<VerificationRecord, Long> {
    List<VerificationRecord> findByStatusOrderByCreatedAtAsc(VerificationRequestStatus status);
    List<VerificationRecord> findByChannelAndStatusOrderByCreatedAtAsc(VerificationLevel channel, VerificationRequestStatus status);
    List<VerificationRecord> findByChannelOrderByCreatedAtAsc(VerificationLevel channel);
    List<VerificationRecord> findAllByOrderByCreatedAtDesc();
    long countByUserId(Long userId);
    VerificationRecord findFirstByUserIdAndChannelOrderByReviewedAtDescIdDesc(Long userId, VerificationLevel channel);
}
