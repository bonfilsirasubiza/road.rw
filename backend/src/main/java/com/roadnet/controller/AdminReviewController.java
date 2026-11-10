package com.roadnet.controller;

import com.roadnet.dto.PagedResponse;
import com.roadnet.model.User;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.ReviewService;
import com.roadnet.exception.ApiException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasAnyRole('SUPER_ADMIN','CONTENT_MODERATOR','SUPPORT_AGENT')")
public class AdminReviewController {

    private final ReviewService reviewService;

    public AdminReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @GetMapping("/reviews")
    public ResponseEntity<PagedResponse<Map<String, Object>>> listReviews(
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(reviewService.listReviews(status, page, size));
    }

    @PostMapping("/reviews/{id}/approve")
    public ResponseEntity<Map<String, String>> approveReview(@PathVariable Long id, HttpServletRequest http) {
        return ResponseEntity.ok(reviewService.approveReview(id, currentAdminId(), http.getRemoteAddr()));
    }

    @PostMapping("/reviews/{id}/remove")
    public ResponseEntity<Map<String, String>> removeReview(@PathVariable Long id,
                                                             @RequestBody Map<String, String> body,
                                                             HttpServletRequest http) {
        String reason = body.getOrDefault("reason", "");
        return ResponseEntity.ok(reviewService.removeReview(id, reason, currentAdminId(), http.getRemoteAddr()));
    }

    @GetMapping("/reviews/{id}/linked-transaction")
    public ResponseEntity<Map<String, Object>> getLinkedTransaction(@PathVariable Long id) {
        return ResponseEntity.ok(reviewService.getLinkedTransaction(id));
    }

    @PostMapping("/ratings/recalculate")
    public ResponseEntity<Map<String, Object>> recalculateRating(@RequestBody Map<String, Object> body) {
        String targetType = (String) body.get("targetType");
        Long targetId = body.get("targetId") != null ? Long.valueOf(String.valueOf(body.get("targetId"))) : null;
        if (targetType == null || targetId == null) {
            throw new ApiException("targetType and targetId are required", org.springframework.http.HttpStatus.BAD_REQUEST);
        }
        return ResponseEntity.ok(reviewService.recalculateRating(targetType, targetId));
    }

    private Long currentAdminId() {
        User admin = CurrentUser.get();
        if (admin == null) {
            throw new ApiException("Not authenticated", org.springframework.http.HttpStatus.UNAUTHORIZED);
        }
        return admin.getId();
    }
}
