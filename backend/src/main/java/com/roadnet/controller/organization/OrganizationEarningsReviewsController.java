package com.roadnet.controller.organization;

import com.roadnet.dto.organization.OrganizationEarningsResponse;
import com.roadnet.dto.organization.OrganizationReviewsResponse;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.organization.OrganizationEarningsReviewsService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/organization")
public class OrganizationEarningsReviewsController {

    private final OrganizationEarningsReviewsService service;

    public OrganizationEarningsReviewsController(OrganizationEarningsReviewsService service) {
        this.service = service;
    }

    @GetMapping("/earnings")
    public OrganizationEarningsResponse earnings() {
        return service.earnings(CurrentUser.get());
    }

    @GetMapping("/reviews")
    public OrganizationReviewsResponse reviews(@RequestParam(required = false) Long profileId) {
        return service.reviews(CurrentUser.get(), profileId);
    }

    @PostMapping("/managed-profiles/{profileId}/reviews/simulate")
    public ResponseEntity<OrganizationReviewsResponse.ReviewWithProfile> simulateReview(
            @PathVariable Long profileId,
            @RequestParam Long bookingId,
            @RequestParam int rating,
            @RequestParam(required = false) String comment) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.simulateReview(CurrentUser.get(), profileId, bookingId, rating, comment));
    }
}