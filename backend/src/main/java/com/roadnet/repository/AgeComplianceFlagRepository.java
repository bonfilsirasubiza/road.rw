package com.roadnet.repository;

import com.roadnet.model.AgeComplianceFlag;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AgeComplianceFlagRepository extends JpaRepository<AgeComplianceFlag, Long> {
    List<AgeComplianceFlag> findByStatusOrderByCreatedAtAsc(String status);
    List<AgeComplianceFlag> findAllByOrderByCreatedAtDesc();
}