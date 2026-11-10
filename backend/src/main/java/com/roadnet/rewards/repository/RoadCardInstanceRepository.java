package com.roadnet.rewards.repository;

import com.roadnet.rewards.model.CardInstanceStatus;
import com.roadnet.rewards.model.RoadCardInstance;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface RoadCardInstanceRepository extends JpaRepository<RoadCardInstance, Long> {

    List<RoadCardInstance> findBySender_IdOrderByCreatedAtDesc(Long senderId);

    List<RoadCardInstance> findByRecipient_IdAndStatusOrderByCreatedAtDesc(Long recipientId, CardInstanceStatus status);

    long countBySender_Id(Long senderId);

    long countByCard_Id(Long cardId);

    @Query("select coalesce(sum(i.amount), 0) from RoadCardInstance i where i.sender.id = :userId")
    long sumAmountBySenderId(@Param("userId") Long userId);

    @Query("select coalesce(sum(i.amount), 0) from RoadCardInstance i where i.recipient.id = :userId")
    long sumAmountByRecipientId(@Param("userId") Long userId);
}