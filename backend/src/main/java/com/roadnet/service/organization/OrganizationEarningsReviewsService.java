package com.roadnet.service.organization;

import com.roadnet.dto.organization.OrganizationEarningsPerProfile;
import com.roadnet.dto.organization.OrganizationEarningsResponse;
import com.roadnet.dto.organization.OrganizationReviewsResponse;
import com.roadnet.dto.provider.ReviewResponse;
import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.model.organization.Organization;
import com.roadnet.model.provider.Booking;
import com.roadnet.model.provider.BookingStatus;
import com.roadnet.model.provider.ProviderProfile;
import com.roadnet.model.provider.Review;
import com.roadnet.model.provider.ReviewStatus;
import com.roadnet.repository.UserRepository;
import com.roadnet.repository.provider.BookingRepository;
import com.roadnet.repository.provider.ListingRepository;
import com.roadnet.repository.provider.ProviderProfileRepository;
import com.roadnet.repository.provider.ReviewRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/**
 * Cross-profile revenue + reputation aggregation over the existing Booking and
 * Review tables. Mirrors the single-provider fee rule (10% platform fee) and
 * sums across every managed profile in the caller's accessible scope.
 */
@Service
public class OrganizationEarningsReviewsService {

    private static final BigDecimal PLATFORM_FEE_RATE = new BigDecimal("0.10");

    private final ProviderProfileRepository profileRepository;
    private final BookingRepository bookingRepository;
    private final ListingRepository listingRepository;
    private final ReviewRepository reviewRepository;
    private final UserRepository userRepository;
    private final OrganizationAccessHelper accessHelper;

    public OrganizationEarningsReviewsService(ProviderProfileRepository profileRepository,
                                              BookingRepository bookingRepository,
                                              ListingRepository listingRepository,
                                              ReviewRepository reviewRepository,
                                              UserRepository userRepository,
                                              OrganizationAccessHelper accessHelper) {
        this.profileRepository = profileRepository;
        this.bookingRepository = bookingRepository;
        this.listingRepository = listingRepository;
        this.reviewRepository = reviewRepository;
        this.userRepository = userRepository;
        this.accessHelper = accessHelper;
    }

    @Transactional(readOnly = true)
    public OrganizationEarningsResponse earnings(User user) {
        Organization org = accessHelper.requireOrganization(user);
        java.util.Set<Long> accessible = accessHelper.accessibleProfileIds(user);
        OrganizationEarningsResponse response = new OrganizationEarningsResponse();
        List<OrganizationEarningsPerProfile> per = new ArrayList<>();
        BigDecimal totalGross = BigDecimal.ZERO;
        BigDecimal totalFees = BigDecimal.ZERO;
        for (ProviderProfile profile : profileRepository.findByOrganizationId(org.getId())) {
            if (!accessible.contains(profile.getId())) {
                continue;
            }
            BigDecimal gross = bookingRepository
                    .findByProviderUserIdAndStatus(profile.getUserId(), BookingStatus.COMPLETED)
                    .stream()
                    .map(this::priceOf)
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                    .setScale(2, RoundingMode.HALF_UP);
            BigDecimal fees = gross.multiply(PLATFORM_FEE_RATE).setScale(2, RoundingMode.HALF_UP);
            BigDecimal net = gross.subtract(fees);
            int completed = bookingRepository
                    .findByProviderUserIdAndStatus(profile.getUserId(), BookingStatus.COMPLETED).size();
            OrganizationEarningsPerProfile p = new OrganizationEarningsPerProfile();
            p.setProfileId(profile.getId());
            p.setProfileName(displayName(profile));
            p.setCompletedBookings(completed);
            p.setGross(gross);
            p.setFees(fees);
            p.setNet(net);
            per.add(p);
            totalGross = totalGross.add(gross);
            totalFees = totalFees.add(fees);
        }
        response.setTotalGross(totalGross.setScale(2, RoundingMode.HALF_UP));
        response.setTotalFees(totalFees.setScale(2, RoundingMode.HALF_UP));
        response.setTotalNet(totalGross.subtract(totalFees).setScale(2, RoundingMode.HALF_UP));
        response.setCurrency("USD");
        response.setPerProfile(per);
        return response;
    }

    @Transactional(readOnly = true)
    public OrganizationReviewsResponse reviews(User user, Long profileId) {
        Organization org = accessHelper.requireOrganization(user);
        java.util.Set<Long> accessible = accessHelper.accessibleProfileIds(user);
        OrganizationReviewsResponse response = new OrganizationReviewsResponse();
        List<OrganizationReviewsResponse.ReviewWithProfile> list = new ArrayList<>();
        long count = 0;
        double ratingSum = 0;
        for (ProviderProfile profile : profileRepository.findByOrganizationId(org.getId())) {
            if (!accessible.contains(profile.getId())) {
                continue;
            }
            if (profileId != null && !profile.getId().equals(profileId)) {
                continue;
            }
            for (Review review : reviewRepository.findByProviderUserIdOrderByCreatedAtDesc(profile.getUserId())) {
                count++;
                ratingSum += review.getRating();
                OrganizationReviewsResponse.ReviewWithProfile rp = new OrganizationReviewsResponse.ReviewWithProfile();
                rp.setProfileId(profile.getId());
                rp.setProfileName(displayName(profile));
                rp.setReview(toReviewResponse(review));
                list.add(rp);
            }
        }
        list.sort(Comparator.comparing((OrganizationReviewsResponse.ReviewWithProfile r) ->
                r.getReview().getCreatedAt(), Comparator.nullsLast(Comparator.naturalOrder())).reversed());
        response.setTotalReviews(count);
        response.setAverageRating(count == 0 ? 0 : Math.round((ratingSum / count) * 100.0) / 100.0);
        response.setReviews(list);
        return response;
    }

    /**
     * Seeds a received review on a completed booking of a managed profile
     * (roster-aware twin of the provider client-simulation stitch), so the
     * aggregation can be verified without a separate client account.
     */
    @Transactional
    public OrganizationReviewsResponse.ReviewWithProfile simulateReview(
            User user, Long profileId, Long bookingId, int rating, String comment) {
        Organization org = accessHelper.requireOrganization(user);
        accessHelper.requireProfileAccess(user, profileId);
        ProviderProfile profile = profileRepository.findByOrganizationId(org.getId()).stream()
                .filter(p -> p.getId().equals(profileId))
                .findFirst()
                .orElseThrow(() -> new ApiException("Managed profile not found", HttpStatus.NOT_FOUND));
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ApiException("Booking not found", HttpStatus.NOT_FOUND));
        if (!booking.getProviderUserId().equals(profile.getUserId())) {
            throw new ApiException("Booking does not belong to this managed profile", HttpStatus.BAD_REQUEST);
        }
        if (booking.getStatus() != BookingStatus.COMPLETED) {
            throw new ApiException("Only completed bookings can be reviewed", HttpStatus.CONFLICT);
        }
        if (rating < 1 || rating > 5) {
            throw new ApiException("Rating must be between 1 and 5", HttpStatus.BAD_REQUEST);
        }
        boolean exists = reviewRepository.findByProviderUserIdOrderByCreatedAtDesc(profile.getUserId()).stream()
                .anyMatch(r -> r.getListingId().equals(booking.getListingId()));
        if (exists) {
            throw new ApiException("A review already exists for this listing", HttpStatus.CONFLICT);
        }
        Review review = new Review();
        review.setProviderUserId(profile.getUserId());
        review.setClientUserId(user.getId());
        review.setListingId(booking.getListingId());
        review.setRating(rating);
        review.setComment(comment);
        review.setStatus(ReviewStatus.ACTIVE);
        Review saved = reviewRepository.save(review);
        OrganizationReviewsResponse.ReviewWithProfile rp = new OrganizationReviewsResponse.ReviewWithProfile();
        rp.setProfileId(profile.getId());
        rp.setProfileName(displayName(profile));
        rp.setReview(toReviewResponse(saved));
        return rp;
    }

    private ReviewResponse toReviewResponse(Review review) {
        ReviewResponse r = new ReviewResponse();
        r.setId(review.getId());
        r.setClientUserId(review.getClientUserId());
        r.setListingId(review.getListingId());
        listingRepository.findById(review.getListingId()).ifPresent(l -> r.setListingTitle(l.getTitle()));
        r.setRating(review.getRating());
        r.setComment(review.getComment());
        r.setStatus(review.getStatus() == null ? null : review.getStatus().name());
        r.setProviderResponse(review.getProviderResponse());
        r.setCreatedAt(review.getCreatedAt() == null ? null : review.getCreatedAt().toString());
        return r;
    }

    private BigDecimal priceOf(com.roadnet.model.provider.Booking booking) {
        return listingRepository.findById(booking.getListingId())
                .map(l -> l.getPrice() == null ? BigDecimal.ZERO : l.getPrice())
                .orElse(BigDecimal.ZERO);
    }

    private String displayName(ProviderProfile profile) {
        String name = userRepository.findById(profile.getUserId()).map(User::getDisplayName).orElse(null);
        return name != null ? name : profile.getBusinessName();
    }
}