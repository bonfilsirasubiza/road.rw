package com.roadnet.repository.provider;

import com.roadnet.model.provider.ReportStatus;
import com.roadnet.model.provider.ReportType;
import com.roadnet.model.provider.SafetyReport;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SafetyReportRepository extends JpaRepository<SafetyReport, Long> {

    List<SafetyReport> findByReporterUserIdOrderByCreatedAtDesc(Long reporterUserId);

    List<SafetyReport> findByTargetUserIdOrderByCreatedAtDesc(Long targetUserId);

    long countByTargetUserId(Long targetUserId);

    long countByTargetUserIdAndStatus(Long targetUserId, ReportStatus status);

    long countByReporterUserId(Long reporterUserId);

    long countByReporterUserIdAndStatus(Long reporterUserId, ReportStatus status);

    long countByReporterUserIdAndType(Long reporterUserId, ReportType type);
}