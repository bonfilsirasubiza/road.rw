package com.roadnet.repository;

import com.roadnet.model.Report;
import com.roadnet.model.Report.ReportType;
import com.roadnet.model.enums.ReportStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface ReportRepository extends JpaRepository<Report, Long> {

    boolean existsByReporterIdAndTypeAndTargetId(Long reporterId, ReportType type, Long targetId);

    List<Report> findTop100ByOrderByCreatedAtDesc();

    List<Report> findByStatusOrderByCreatedAtDesc(ReportStatus status);

    /**
     * The caller's own report history. Deliberately scoped by reporter id so
     * the member-facing Support screen can never read another member's reports.
     */
    List<Report> findTop100ByReporterIdOrderByCreatedAtDesc(Long reporterId);

    long countByStatus(ReportStatus status);

    /**
     * Reports actually resolved inside the window. Filtered on
     * {@code resolvedAt} rather than {@code createdAt} so the figure reflects
     * moderation throughput instead of filing volume.
     */
    long countByStatusAndResolvedAtAfter(ReportStatus status, LocalDateTime after);

    long countByStatusNot(ReportStatus status);
}