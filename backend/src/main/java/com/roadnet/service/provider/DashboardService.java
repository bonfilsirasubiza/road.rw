package com.roadnet.service.provider;

import com.roadnet.dto.provider.BookingResponse;
import com.roadnet.dto.provider.ListingResponse;
import com.roadnet.dto.provider.ProviderDashboardResponse;
import com.roadnet.dto.provider.ProviderDashboardResponse.Counts;
import com.roadnet.dto.provider.ProviderProfileResponse;
import com.roadnet.model.User;
import com.roadnet.model.provider.BookingStatus;
import com.roadnet.model.provider.ListingStatus;
import com.roadnet.repository.provider.BookingRepository;
import com.roadnet.repository.provider.ListingRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Aggregates the provider portal home screen: profile + trust + completeness,
 * headline counts, upcoming bookings, and listing moderation status.
 */
@Service("providerDashboardService")
public class DashboardService {

    private final BookingService bookingService;
    private final ListingService listingService;
    private final ProviderService providerService;
    private final TrustService trustService;
    private final BookingRepository bookingRepository;
    private final ListingRepository listingRepository;

    public DashboardService(BookingService bookingService,
                            ListingService listingService,
                            ProviderService providerService,
                            TrustService trustService,
                            BookingRepository bookingRepository,
                            ListingRepository listingRepository) {
        this.bookingService = bookingService;
        this.listingService = listingService;
        this.providerService = providerService;
        this.trustService = trustService;
        this.bookingRepository = bookingRepository;
        this.listingRepository = listingRepository;
    }

    @Transactional(readOnly = true)
    public ProviderDashboardResponse build(User user) {
        ProviderDashboardResponse response = new ProviderDashboardResponse();
        ProviderProfileResponse profile = providerService.getMyProfileSafe(user);
        if (profile == null) {
            // provider has not onboarded yet
            response.setProfile(null);
            response.setTrustScore(0);
            response.setCompleteness(0.0);
            return response;
        }
        response.setProfile(profile);

        TrustService.TrustResult trust = trustService.evaluate(user.getId());
        TrustService.Completeness completeness = trustService.fullCompleteness(user.getId());

        response.setTrustScore(trust.score());
        response.setVerified(trust.verified());
        response.setCompleteness(completeness.score());
        response.setCompletenessItems(completeness.items());
        response.setMissingSteps(completeness.missing());

        Counts counts = new Counts();
        counts.setLiveListings(listingRepository.countByProviderUserIdAndStatus(user.getId(), ListingStatus.LIVE));
        counts.setPendingListings(listingRepository.countByProviderUserIdAndStatus(user.getId(), ListingStatus.PENDING_APPROVAL));
        counts.setConfirmedBookings(bookingRepository.countByProviderUserIdAndStatus(user.getId(), BookingStatus.CONFIRMED));
        counts.setRequestedBookings(bookingRepository.countByProviderUserIdAndStatus(user.getId(), BookingStatus.REQUESTED));
        counts.setCompletedBookings(bookingRepository.countByProviderUserIdAndStatus(user.getId(), BookingStatus.COMPLETED));
        response.setCount(counts);

        response.setUpcomingBookings(bookingService.listMine(user, BookingStatus.CONFIRMED.name()));

        List<ListingResponse> live = listingService.listMine(user).stream()
                .filter(l -> List.of(ListingStatus.LIVE.name()).contains(l.getStatus()))
                .toList();
        List<ListingResponse> pending = listingService.listMine(user).stream()
                .filter(l -> l.getStatus().equals(ListingStatus.PENDING_APPROVAL.name()))
                .toList();
        response.setLiveListings(live);
        response.setPendingListings(pending);

        reviewCounts(response, user);

        return response;
    }

    private void reviewCounts(ProviderDashboardResponse response, User user) {
        TrustService.ProfileLens reviews = trustService.evaluate(user.getId()).lens();
        response.getCount().setReviews(reviews.reviewCount);
        response.getCount().setAverageRating(Math.round(reviews.avgRating * 10.0) / 10.0);
    }
}