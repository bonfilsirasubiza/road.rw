package com.roadnet.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.roadnet.dto.PagedResponse;
import com.roadnet.exception.ApiException;
import com.roadnet.model.Review;
import com.roadnet.model.ReviewReport;
import com.roadnet.model.enums.ReviewReportStatus;
import com.roadnet.model.enums.ReviewStatus;
import com.roadnet.model.enums.ReviewTargetType;
import com.roadnet.repository.ReviewReportRepository;
import com.roadnet.repository.ReviewRepository;
import com.roadnet.repository.TransactionRepository;
import com.roadnet.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class ReviewService {

    private static final Logger log = LoggerFactory.getLogger(ReviewService.class);

    private final ReviewRepository reviewRepository;
    private final ReviewReportRepository reviewReportRepository;
    private final UserRepository userRepository;
    private final TransactionRepository transactionRepository;
    private final AuditService auditService;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public ReviewService(ReviewRepository reviewRepository,
                         ReviewReportRepository reviewReportRepository,
                         UserRepository userRepository,
                         TransactionRepository transactionRepository,
                         AuditService auditService) {
        this.reviewRepository = reviewRepository;
        this.reviewReportRepository = reviewReportRepository;
        this.userRepository = userRepository;
        this.transactionRepository = transactionRepository;
        this.auditService = auditService;
    }

    public PagedResponse<Map<String, Object>> listReviews(String status, int page, int size) {
        ReviewStatus statusEnum = null;
        if (status != null && !status.isBlank()) {
            try {
                statusEnum = ReviewStatus.valueOf(status.trim().toUpperCase());
            } catch (IllegalArgumentException e) {
                statusEnum = null;
            }
        }
        Page<Review> result = reviewRepository.findAll(ReviewRepository.filter(statusEnum), PageRequest.of(page, size));
        List<Map<String, Object>> content = result.getContent().stream()
                .map(this::mapReview)
                .toList();
        return new PagedResponse<>(content, result.getTotalElements(), result.getTotalPages(),
                result.getNumber(), result.getSize(), result.isFirst(), result.isLast());
    }

    @Transactional
    public Map<String, String> approveReview(Long reviewId, Long adminId, String ip) {
        Review review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new ApiException("Review not found", HttpStatus.NOT_FOUND));

        String before = statusToJson(review);
        review.setStatus(ReviewStatus.PUBLISHED);
        reviewRepository.save(review);

        auditService.record(adminId, "REVIEW_APPROVED", "Review", String.valueOf(reviewId),
                before, statusToJson(review), ip);

        return Map.of("message", "Review approved");
    }

    @Transactional
    public Map<String, String> removeReview(Long reviewId, String reason, Long adminId, String ip) {
        Review review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new ApiException("Review not found", HttpStatus.NOT_FOUND));

        String before = statusToJson(review);
        review.setStatus(ReviewStatus.REMOVED);
        reviewRepository.save(review);

        Map<String, Object> auditDetail = new HashMap<>();
        auditDetail.put("status", "REMOVED");
        auditDetail.put("reason", reason != null ? reason : "");
        auditService.record(adminId, "REVIEW_REMOVED", "Review", String.valueOf(reviewId),
                before, auditDetail, ip);

        Map<String, Object> recalcResult = recalculateRatingInternal(review.getTargetType(), review.getTargetId());

        return Map.of("message", "Review removed", "newAverageRating", String.valueOf(recalcResult.get("averageRating")));
    }

    public Map<String, Object> getLinkedTransaction(Long reviewId) {
        Review review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new ApiException("Review not found", HttpStatus.NOT_FOUND));

        if (review.getLinkedBookingOrConnectionId() == null) {
            return Map.of("linked", false, "message", "No linked transaction found");
        }

        return Map.of(
                "linked", true,
                "bookingOrConnectionId", review.getLinkedBookingOrConnectionId(),
                "message", "Linked to booking/connection #" + review.getLinkedBookingOrConnectionId()
        );
    }

    public Map<String, Object> recalculateRating(String targetType, Long targetId) {
        ReviewTargetType enumType;
        try {
            enumType = ReviewTargetType.valueOf(targetType.toUpperCase());
        } catch (Exception e) {
            enumType = null;
        }
        return recalculateRatingInternal(enumType, targetId);
    }

    private Map<String, Object> recalculateRatingInternal(ReviewTargetType targetType, Long targetId) {
        Double avg = reviewRepository.averageRatingByTarget(targetType, targetId);
        long count = reviewRepository.findByTargetTypeAndTargetIdOrderByCreatedAtDesc(targetType, targetId).stream()
                .filter(r -> r.getStatus() == ReviewStatus.PUBLISHED)
                .count();

        return Map.of(
                "targetType", String.valueOf(targetType),
                "targetId", targetId,
                "averageRating", avg != null ? Math.round(avg * 10.0) / 10.0 : 0,
                "reviewCount", count
        );
    }

    private Map<String, Object> mapReview(Review r) {
        Map<String, Object> m = new HashMap<>();
        m.put("id", r.getId());
        m.put("authorUserId", r.getAuthorUserId());
        m.put("targetType", r.getTargetType() != null ? r.getTargetType().name() : null);
        m.put("targetId", r.getTargetId());
        m.put("rating", r.getRating());
        m.put("text", r.getText());
        m.put("status", r.getStatus().name());
        m.put("linkedBookingOrConnectionId", r.getLinkedBookingOrConnectionId());
        m.put("createdAt", r.getCreatedAt());

        long reportCount = reviewReportRepository.findByStatusOrderByCreatedAtDesc(ReviewReportStatus.OPEN).stream()
                .filter(rp -> rp.getReviewId().equals(r.getId()))
                .count();
        m.put("reportCount", reportCount);

        return m;
    }

    private String statusToJson(Object entity) {
        if (entity == null) return null;
        try {
            return objectMapper.writeValueAsString(entity);
        } catch (Exception e) {
            return String.valueOf(entity);
        }
    }
}
