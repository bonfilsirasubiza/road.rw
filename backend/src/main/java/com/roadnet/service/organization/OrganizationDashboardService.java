package com.roadnet.service.organization;

import com.roadnet.dto.organization.OrganizationDashboardResponse;
import com.roadnet.dto.organization.OrganizationEarningsResponse;
import com.roadnet.model.User;
import com.roadnet.model.organization.Organization;
import com.roadnet.model.provider.BookingStatus;
import com.roadnet.model.provider.ListingStatus;
import com.roadnet.model.provider.ProviderProfile;
import com.roadnet.model.provider.ReportStatus;
import com.roadnet.model.provider.Review;
import com.roadnet.repository.provider.BookingRepository;
import com.roadnet.repository.provider.ListingRepository;
import com.roadnet.repository.provider.ProviderProfileRepository;
import com.roadnet.repository.provider.ReviewRepository;
import com.roadnet.repository.provider.SafetyReportRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Organization-wide dashboard analytics. Aggregates only what the caller may
 * access (owner/manager/empty scope = full roster; scoped staff = their scope).
 */
@Service
public class OrganizationDashboardService {

    private static final BigDecimal PLATFORM_FEE_RATE = new BigDecimal("0.10");

    private final ProviderProfileRepository profileRepository;
    private final ListingRepository listingRepository;
    private final BookingRepository bookingRepository;
    private final ReviewRepository reviewRepository;
    private final SafetyReportRepository reportRepository;
    private final OrganizationAccessHelper accessHelper;
    private final OrganizationEarningsReviewsService earningsReviewsService;

    public OrganizationDashboardService(ProviderProfileRepository profileRepository,
                                        ListingRepository listingRepository,
                                        BookingRepository bookingRepository,
                                        ReviewRepository reviewRepository,
                                        SafetyReportRepository reportRepository,
                                        OrganizationAccessHelper accessHelper,
                                        OrganizationEarningsReviewsService earningsReviewsService) {
        this.profileRepository = profileRepository;
        this.listingRepository = listingRepository;
        this.bookingRepository = bookingRepository;
        this.reviewRepository = reviewRepository;
        this.reportRepository = reportRepository;
        this.accessHelper = accessHelper;
        this.earningsReviewsService = earningsReviewsService;
    }

    @Transactional(readOnly = true)
    public OrganizationDashboardResponse dashboard(User user) {
        Organization org = accessHelper.requireOrganization(user);
        java.util.Set<Long> accessible = accessHelper.accessibleProfileIds(user);
        List<ProviderProfile> roster = profileRepository.findByOrganizationId(org.getId()).stream()
                .filter(p -> accessible.contains(p.getId())).toList();

        OrganizationDashboardResponse d = new OrganizationDashboardResponse();
        d.setManagedProfileCount(roster.size());

        long totalListings = 0;
        long liveListings = 0;
        long totalBookings = 0;
        long requested = 0;
        long confirmed = 0;
        long completed = 0;
        long totalReviews = 0;
        double ratingSum = 0;
        long openReports = 0;
        Map<String, Object> weekly = new LinkedHashMap<>();

        for (ProviderProfile profile : roster) {
            totalListings += listingRepository.findByProviderUserIdOrderByUpdatedAtDesc(profile.getUserId()).size();
            liveListings += listingRepository.findByProviderUserIdOrderByUpdatedAtDesc(profile.getUserId()).stream()
                    .filter(l -> l.getStatus() == ListingStatus.LIVE && !l.isPaused()).count();
            List<com.roadnet.model.provider.Booking> bookings = bookingRepository.findByProviderUserIdOrderByCreatedAtDesc(profile.getUserId());
            totalBookings += bookings.size();
            requested += bookings.stream().filter(b -> b.getStatus() == BookingStatus.REQUESTED).count();
            confirmed += bookings.stream().filter(b -> b.getStatus() == BookingStatus.CONFIRMED).count();
            completed += bookings.stream().filter(b -> b.getStatus() == BookingStatus.COMPLETED).count();
            onWeekCount(bookings, weekly);
            List<Review> reviews = reviewRepository.findByProviderUserIdOrderByCreatedAtDesc(profile.getUserId());
            totalReviews += reviews.size();
            ratingSum += reviews.stream().mapToInt(Review::getRating).reduce(0, Integer::sum);
            openReports += reportRepository.countByTargetUserIdAndStatus(profile.getUserId(), ReportStatus.OPEN);
        }

        OrganizationEarningsResponse earnings = earningsReviewsService.earnings(user);

        d.setTotalListings(totalListings);
        d.setLiveListings(liveListings);
        d.setTotalBookings(totalBookings);
        d.setRequestedBookings(requested);
        d.setConfirmedBookings(confirmed);
        d.setCompletedBookings(completed);
        d.setTotalReviews(totalReviews);
        d.setAverageRating(totalReviews == 0 ? 0 : Math.round((ratingSum / (double) totalReviews) * 100.0) / 100.0);
        d.setTotalNetEarnings(earnings.getTotalNet() == null ? BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP) : earnings.getTotalNet());
        d.setOpenSafetyReports(openReports);
        d.setWeeklyBookings(weekly);
        return d;
    }

    private void onWeekCount(List<com.roadnet.model.provider.Booking> bookings, Map<String, Object> weekly) {
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        LocalDate start = today.minusDays(6);
        for (com.roadnet.model.provider.Booking b : bookings) {
            if (b.getCreatedAt() == null) {
                continue;
            }
            LocalDate day = b.getCreatedAt().toLocalDate();
            if (!day.isBefore(start) && !day.isAfter(today)) {
                String key = day.getDayOfWeek() == DayOfWeek.SUNDAY ? "Sun" : day.getDayOfWeek().name().substring(0, 3);
                weekly.merge(key, 1, (a, v) -> ((Integer) a) + 1);
            }
        }
    }
}