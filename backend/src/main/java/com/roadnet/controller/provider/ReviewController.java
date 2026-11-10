package com.roadnet.controller.provider;

import com.roadnet.dto.provider.ReviewResponse;
import com.roadnet.dto.provider.ReviewRespondRequest;
import com.roadnet.dto.provider.ReviewSummaryResponse;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.provider.ReviewService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/provider/reviews")
public class ReviewController {

    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @GetMapping("/summary")
    public ReviewSummaryResponse summary() {
        return reviewService.summary(CurrentUser.get());
    }

    @PostMapping("/{id}/respond")
    public ReviewResponse respond(@PathVariable Long id, @Valid @RequestBody ReviewRespondRequest request) {
        return reviewService.respond(CurrentUser.get(), id, request);
    }

    @PostMapping("/{id}/flag")
    public ReviewResponse flag(@PathVariable Long id, @RequestParam(required = false) String reason) {
        return reviewService.flag(CurrentUser.get(), id, reason);
    }

    @PostMapping("/simulate")
    public ReviewResponse simulate(@RequestParam Long bookingId,
                                   @RequestParam int rating,
                                   @RequestParam(required = false) String comment) {
        return reviewService.simulate(CurrentUser.get(), bookingId, rating, comment);
    }
}