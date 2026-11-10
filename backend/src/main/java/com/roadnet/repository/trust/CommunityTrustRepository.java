package com.roadnet.repository.trust;

import com.roadnet.model.trust.CommunityTrustEvent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CommunityTrustRepository extends JpaRepository<CommunityTrustEvent, Long> {

    List<CommunityTrustEvent> findByTargetUserIdOrderByCreatedAtDesc(Long targetUserId);

    int countByTargetUserIdAndAction(Long targetUserId, com.roadnet.model.trust.CommunityTrustAction action);
}