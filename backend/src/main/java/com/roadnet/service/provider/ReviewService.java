package com.roadnet.service.provider;

import com.roadnet.dto.provider.ReviewResponse;
import com.roadnet.dto.provider.ReviewRespondRequest;
import com.roadnet.dto.provider.ReviewSummaryResponse;
import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.model.provider.Booking;
import com.roadnet.model.provider.BookingStatus;
import com.roadnet.model.provider.Listing;
import com.roadnet.model.provider.Review;
import com.roadnet.model.provider.ReviewStatus;
import com.roadnet.repository.provider.BookingRepository;
import com.roadnet.repository.provider.ListingRepository;
import com.roadnet.repository.provider.ReviewRepository;
import com.roadnet.rewards.model.PointsAction;
import com.roadnet.rewards.service.RewardsCoreService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service("providerReviewService")
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final BookingRepository bookingRepository;
    private final ListingRepository listingRepository;

    public ReviewService(ReviewRepository reviewRepository,
                         BookingRepository bookingRepository,
                         ListingRepository listingRepository,
                         RewardsCoreService rewardsCore) {
        this.reviewRepository = reviewRepository;
        this.bookingRepository = bookingRepository;
        this.listingRepository = listingRepository;
        this.rewardsCore = rewardsCore;
    }

    private final RewardsCoreService rewardsCore;

    @Transactional(readOnly = true)
    public ReviewSummaryResponse summary(User user) {
        List<Review> reviews = reviewRepository.findByProviderUserIdOrderByCreatedAtDesc(user.getId());
        ReviewSummaryResponse response = new ReviewSummaryResponse();
        response.setTotalReviews(reviews.size());
        response.setReviews(reviews.stream().map(this::toResponse).toList());
        if (!reviews.isEmpty()) {
            double avg = reviews.stream().mapToInt(Review::getRating).average().orElse(0);
            response.setAverageRating(Math.round(avg * 10.0) / 10.0);
            response.setFiveStar(count(reviews, 5));
            response.setFourStar(count(reviews, 4));
            response.setThreeStar(count(reviews, 3));
            response.setTwoStar(count(reviews, 2));
            response.setOneStar(count(reviews, 1));
        }
        return response;
    }

    @Transactional
    public ReviewResponse respond(User user, Long reviewId, ReviewRespondRequest request) {
        Review review = requireOwned(user, reviewId);
        if (review.getStatus() == ReviewStatus.REMOVED) {
            throw new ApiException("Cannot respond to a removed review", HttpStatus.CONFLICT);
        }
        review.setProviderResponse(request.getResponse());
        review.setStatus(ReviewStatus.RESPONDED);
        return toResponse(reviewRepository.save(review));
    }

    @Transactional
    public ReviewResponse flag(User user, Long reviewId, String reason) {
        Review review = requireOwned(user, reviewId);
        review.setAutomatedReportAt(reason == null || reason.isBlank() ? "Flagged by provider" : reason);
        review.setStatus(ReviewStatus.FLAGGED);
        return toResponse(reviewRepository.save(review));
    }

    @Transactional
    public ReviewResponse submitByClient(User client, Long bookingId, int rating, String comment) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ApiException("Booking not found", HttpStatus.NOT_FOUND));
        if (!booking.getClientUserId().equals(client.getId())) {
            throw new ApiException("Forbidden", HttpStatus.FORBIDDEN);
        }
        if (booking.getStatus() != BookingStatus.COMPLETED) {
            throw new ApiException("Only completed bookings can be reviewed", HttpStatus.CONFLICT);
        }
        if (rating < 1 || rating > 5) {
            throw new ApiException("Rating must be between 1 and 5", HttpStatus.BAD_REQUEST);
        }
        boolean exists = reviewRepository.findByProviderUserIdOrderByCreatedAtDesc(booking.getProviderUserId()).stream()
                .anyMatch(r -> bookingId.equals(r.getBookingId()));
        if (exists) {
            throw new ApiException("A review already exists for this booking", HttpStatus.CONFLICT);
        }
        Review review = new Review();
        review.setProviderUserId(booking.getProviderUserId());
        review.setClientUserId(client.getId());
        review.setListingId(booking.getListingId());
        review.setBookingId(bookingId);
        review.setRating(rating);
        review.setComment(comment);
        review.setStatus(ReviewStatus.ACTIVE);
        Review saved = reviewRepository.save(review);
        if (rating >= 4) {
            rewardsCore.award(booking.getProviderUserId(), PointsAction.POSITIVE_FEEDBACK, "REVIEW", saved.getId(),
                    PointsAction.POSITIVE_FEEDBACK.getValue(), "Positive feedback received");
        }
        rewardsCore.recomputeBadges(booking.getProviderUserId());
        return toResponse(saved);
    }

    /**
     * TEMP client-simulation stub (provider track). The client track posts
     * reviews; this lets the provider track seed received reviews from e.g. a
     * completed booking for local verification. One review per booking.
     */
    @Transactional
    public ReviewResponse simulate(User user, Long bookingId, int rating, String comment) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ApiException("Booking not found", HttpStatus.NOT_FOUND));
        if (!booking.getProviderUserId().equals(user.getId())) {
            throw new ApiException("Forbidden", HttpStatus.FORBIDDEN);
        }
        if (booking.getStatus() != BookingStatus.COMPLETED) {
            throw new ApiException("Only completed bookings can be reviewed", HttpStatus.CONFLICT);
        }
        if (rating < 1 || rating > 5) {
            throw new ApiException("Rating must be between 1 and 5", HttpStatus.BAD_REQUEST);
        }
        boolean exists = reviewRepository.findByProviderUserIdOrderByCreatedAtDesc(user.getId()).stream()
                .anyMatch(r -> r.getListingId().equals(booking.getListingId()));
        if (exists) {
            throw new ApiException("A review already exists for this listing", HttpStatus.CONFLICT);
        }
        Review review = new Review();
        review.setProviderUserId(user.getId());
        review.setClientUserId(booking.getClientUserId());
        review.setListingId(booking.getListingId());
        review.setRating(rating);
        review.setComment(comment);
        review.setStatus(ReviewStatus.ACTIVE);
        Review saved = reviewRepository.save(review);
        if (rating >= 4) {
            rewardsCore.award(user.getId(), PointsAction.POSITIVE_FEEDBACK, "REVIEW", saved.getId(),
                    PointsAction.POSITIVE_FEEDBACK.getValue(), "Positive feedback received");
        }
        rewardsCore.recomputeBadges(user.getId());
        return toResponse(saved);
    }

    private ReviewResponse toResponse(Review review) {
        ReviewResponse response = new ReviewResponse();
        response.setId(review.getId());
        response.setClientUserId(review.getClientUserId());
        response.setListingId(review.getListingId());
        response.setRating(review.getRating());
        response.setComment(review.getComment());
        response.setStatus(review.getStatus() == null ? null : review.getStatus().name());
        response.setProviderResponse(review.getProviderResponse());
        response.setCreatedAt(review.getCreatedAt() == null ? null : review.getCreatedAt().toString());
        listingRepository.findById(review.getListingId()).ifPresent(l -> response.setListingTitle(l.getTitle()));
        return response;
    }

    private Review requireOwned(User user, Long id) {
        Review review = reviewRepository.findById(id)
                .orElseThrow(() -> new ApiException("Review not found", HttpStatus.NOT_FOUND));
        if (!review.getProviderUserId().equals(user.getId())) {
            throw new ApiException("Forbidden", HttpStatus.FORBIDDEN);
        }
        return review;
    }

    private long count(List<Review> reviews, int rating) {
        return reviews.stream().filter(r -> r.getRating() == rating).count();
    }
}