package com.roadnet.repository;

import com.roadnet.model.OtpRecord;
import com.roadnet.model.enums.OtpPurpose;
import com.roadnet.model.enums.OtpStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface OtpRecordRepository extends JpaRepository<OtpRecord, Long> {

    List<OtpRecord> findByUserIdAndPurposeAndChannelAndTargetOrderByCreatedAtDesc(
            Long userId, OtpPurpose purpose, String channel, String target);

    OtpRecord findTopByUserIdAndPurposeAndChannelOrderByCreatedAtDesc(Long userId, OtpPurpose purpose, String channel);

    @Modifying
    @Query("update OtpRecord o set o.status = :status where o.purpose = :purpose and o.userId = :userId and o.status = 'PENDING'")
    void revokePending(@Param("userId") Long userId, @Param("purpose") OtpPurpose purpose, @Param("status") OtpStatus status);

    @Query("select o from OtpRecord o where o.expiresAt < :now and o.status = 'PENDING'")
    List<OtpRecord> findExpiredPending(@Param("now") LocalDateTime now);

    long countByUserIdAndPurposeAndChannelAndTargetAndStatus(Long userId, OtpPurpose purpose, String channel, String target, OtpStatus status);
}