package com.roadnet.controller;

import com.roadnet.dto.provider.ReviewResponse;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.provider.ReviewService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/reviews")
public class ClientReviewController {

    private final ReviewService reviewService;

    public ClientReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @PostMapping
    public ResponseEntity<ReviewResponse> submit(@RequestBody Map<String, Object> body) {
        if (body.get("bookingId") == null) {
            throw new com.roadnet.exception.ApiException("bookingId is required", HttpStatus.BAD_REQUEST);
        }
        if (body.get("rating") == null) {
            throw new com.roadnet.exception.ApiException("rating is required", HttpStatus.BAD_REQUEST);
        }
        Long bookingId;
        int rating;
        try {
            bookingId = Long.valueOf(String.valueOf(body.get("bookingId")));
        } catch (NumberFormatException e) {
            throw new com.roadnet.exception.ApiException("bookingId must be a valid number", HttpStatus.BAD_REQUEST);
        }
        try {
            rating = Integer.parseInt(String.valueOf(body.get("rating")));
        } catch (NumberFormatException e) {
            throw new com.roadnet.exception.ApiException("rating must be a valid integer", HttpStatus.BAD_REQUEST);
        }
        String comment = body.get("comment") == null ? null : String.valueOf(body.get("comment"));
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(reviewService.submitByClient(CurrentUser.get(), bookingId, rating, comment));
    }
}