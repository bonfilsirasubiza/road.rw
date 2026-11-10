package com.roadnet.repository;

import com.roadnet.model.ReviewReport;
import com.roadnet.model.enums.ReviewReportStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ReviewReportRepository extends JpaRepository<ReviewReport, Long> {

    List<ReviewReport> findByStatusOrderByCreatedAtDesc(ReviewReportStatus status);

    ReviewReport findByReviewIdAndReportedByUserId(Long reviewId, Long reportedByUserId);

    long countByStatus(ReviewReportStatus status);
}
