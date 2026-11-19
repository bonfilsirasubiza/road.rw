package com.roadnet.repository.fantasy;

import com.roadnet.model.fantasy.FantasySafetyAcknowledgement;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FantasySafetyAcknowledgementRepository extends JpaRepository<FantasySafetyAcknowledgement, Long> {

    Optional<FantasySafetyAcknowledgement> findByUserIdAndChecklistVersion(Long userId, String checklistVersion);

    List<FantasySafetyAcknowledgement> findByUserIdOrderByAcknowledgedAtDesc(Long userId);
}
