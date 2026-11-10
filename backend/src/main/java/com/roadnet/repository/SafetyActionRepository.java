package com.roadnet.repository;

import com.roadnet.model.SafetyAction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SafetyActionRepository extends JpaRepository<SafetyAction, Long> {
    List<SafetyAction> findByReportIdOrderByCreatedAtDesc(Long reportId);
}
