package com.roadnet.repository;

import com.roadnet.model.ScheduledReport;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ScheduledReportRepository extends JpaRepository<ScheduledReport, Long> {
    List<ScheduledReport> findAllByOrderByCreatedAtDesc();
}