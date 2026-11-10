package com.roadnet.service.provider;

import com.roadnet.dto.provider.ProviderProfileResponse.CompletenessItem;
import com.roadnet.model.provider.Booking;
import com.roadnet.model.provider.BookingStatus;
import com.roadnet.model.provider.ListingStatus;
import com.roadnet.model.provider.ProviderProfile;
import com.roadnet.model.provider.ProviderStatus;
import com.roadnet.model.provider.Review;
import com.roadnet.model.provider.VerificationSubmission;
import com.roadnet.model.provider.VerificationStatus;
import com.roadnet.repository.UserRepository;
import com.roadnet.repository.provider.BookingRepository;
import com.roadnet.repository.provider.ListingRepository;
import com.roadnet.repository.provider.ProviderProfileRepository;
import com.roadnet.repository.provider.ReviewRepository;
import com.roadnet.repository.provider.VerificationSubmissionRepository;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

/**
 * Computes a provider's trust score (0-100), verification badge, and a profile
 * completeness checklist from verified behaviour signals. The trust score is
 * derived on read, never user-editable, so it cannot be gamed directly.
 */
@Service
public class TrustService {

    private final ProviderProfileRepository profileRepository;
    private final VerificationSubmissionRepository verificationRepository;
    private final ListingRepository listingRepository;
    private final BookingRepository bookingRepository;
    private final ReviewRepository reviewRepository;

    public TrustService(ProviderProfileRepository profileRepository,
                        VerificationSubmissionRepository verificationRepository,
                        ListingRepository listingRepository,
                        BookingRepository bookingRepository,
                        ReviewRepository reviewRepository,
                        UserRepository userRepository) {
        this.profileRepository = profileRepository;
        this.verificationRepository = verificationRepository;
        this.listingRepository = listingRepository;
        this.bookingRepository = bookingRepository;
        this.reviewRepository = reviewRepository;
    }

    /**
     * @return 0-100 trust score plus whether the account is "verified".
     */
    public TrustResult evaluate(Long userId) {
        ProviderProfile profile = profileRepository.findByUserId(userId).orElse(null);
        if (profile == null) {
            return new TrustResult(0, false, new ProfileLens());
        }
        return new TrustResult(compute(userId, profile), checkVerified(profile), toLens(userId, profile));
    }

    public int compute(Long userId, ProviderProfile profile) {
        int score = 0;

        // 1) Identity verification (up to 30)
        List<VerificationSubmission> submissions =
                verificationRepository.findByProviderProfileIdOrderBySubmittedAtDesc(profile.getId());
        if (!submissions.isEmpty() && submissions.get(0).getStatus() != null) {
            switch (submissions.get(0).getStatus()) {
                case APPROVED -> score += 30;
                case PENDING -> score += 8;
                case REJECTED -> score += 2;
            }
        }

        // 2) Provider status (up to 15)
        if (profile.getStatus() == ProviderStatus.ACTIVE) score += 15;
        else if (profile.getStatus() == ProviderStatus.PENDING_ADMIN_REVIEW) score += 4;

        // 3) Profile completeness (up to 15)
        score += (int) Math.round(completeness(profile).score() * 15);

        // 4) Live listings (up to 10)
        long live = listingRepository.findByProviderUserIdAndStatus(userId, ListingStatus.LIVE).size();
        score += (int) Math.min(10, live * 2);

        // 5) Completed bookings (up to 15)
        long completed = bookingRepository.findByProviderUserIdAndStatus(userId, BookingStatus.COMPLETED).size();
        score += (int) Math.min(15, completed * 3);

        // 6) Review quality (up to 15)
        List<Review> reviews = reviewRepository.findByProviderUserIdOrderByCreatedAtDesc(userId);
        if (!reviews.isEmpty()) {
            double avg = reviews.stream().mapToInt(Review::getRating).average().orElse(0);
            score += (int) Math.round((avg / 5.0) * 15);
        }

        // 7) Response rate proxy: inbound bookings that were decided (up to 5)
        List<Booking> all = bookingRepository.findByProviderUserIdOrderByCreatedAtDesc(userId);
        long decided = all.stream()
                .filter(b -> b.getStatus() == BookingStatus.CONFIRMED
                        || b.getStatus() == BookingStatus.DECLINED
                        || b.getStatus() == BookingStatus.COMPLETED)
                .count();
        if (!all.isEmpty()) {
            score += (int) Math.round(((double) decided / all.size()) * 5);
        }

        return Math.max(0, Math.min(100, score));
    }

    private boolean checkVerified(ProviderProfile profile) {
        List<VerificationSubmission> submissions =
                verificationRepository.findByProviderProfileIdOrderBySubmittedAtDesc(profile.getId());
        return !submissions.isEmpty() && submissions.get(0).getStatus() != null
                && submissions.get(0).getStatus() == VerificationStatus.APPROVED;
    }

    private ProfileLens toLens(Long userId, ProviderProfile profile) {
        ProfileLens lens = new ProfileLens();
        lens.completeness = completeness(profile);
        List<Review> reviews = reviewRepository.findByProviderUserIdOrderByCreatedAtDesc(userId);
        lens.reviewCount = reviews.size();
        lens.avgRating = reviews.isEmpty() ? 0 : reviews.stream().mapToInt(Review::getRating).average().orElse(0);
        lens.liveListings = (int) listingRepository.countByProviderUserIdAndStatus(userId, ListingStatus.LIVE);
        List<Booking> all = bookingRepository.findByProviderUserIdOrderByCreatedAtDesc(userId);
        lens.totalBookings = all.size();
        lens.completedBookings = all.stream()
                .filter(b -> b.getStatus() == BookingStatus.COMPLETED).count();
        lens.decided = all.stream()
                .filter(b -> b.getStatus() == BookingStatus.CONFIRMED
                        || b.getStatus() == BookingStatus.DECLINED
                        || b.getStatus() == BookingStatus.COMPLETED).count();
        return lens;
    }

    /**
     * Profile completeness checklist as a score 0.0-1.0 plus human-friendly items.
     */
    public Completeness fullCompleteness(Long userId) {
        ProviderProfile profile = profileRepository.findByUserId(userId).orElse(null);
        if (profile == null) {
            return new Completeness(0.0, List.of(), 0, 0);
        }
        return completeness(profile);
    }

    private Completeness completeness(ProviderProfile profile) {
        List<CompletenessItem> items = new ArrayList<>();

        items.add(new CompletenessItem("Account type set", profile.getProviderType() != null));
        items.add(new CompletenessItem("Business / personal name",
                profile.getBusinessName() != null && !profile.getBusinessName().isBlank()));
        items.add(new CompletenessItem("Country",
                profile.getCountry() != null && !profile.getCountry().isBlank()));
        items.add(new CompletenessItem("City",
                profile.getCity() != null && !profile.getCity().isBlank()));
        items.add(new CompletenessItem("Bio / description",
                profile.getBio() != null && !profile.getBio().isBlank()));
        items.add(new CompletenessItem("At least one category",
                profile.getCategoriesOffered() != null && !profile.getCategoriesOffered().isEmpty()));
        items.add(new CompletenessItem("Languages",
                profile.getLanguages() != null && !profile.getLanguages().isEmpty()));
        boolean hasVerification = !verificationRepository
                .findByProviderProfileIdOrderBySubmittedAtDesc(profile.getId()).isEmpty();
        items.add(new CompletenessItem("Identity verification submitted", hasVerification));

        int done = (int) items.stream().filter(CompletenessItem::done).count();
        int total = items.size();
        double pct = total == 0 ? 0.0 : Math.round((done * 100.0) / total) / 100.0;
        return new Completeness(pct, items, done, total);
    }

    public record Completeness(double score, List<CompletenessItem> items, int done, int total) {
        public int missing() {
            return total - done;
        }
    }

    public record TrustResult(int score, boolean verified, ProfileLens lens) {
    }

    public static class ProfileLens {
        public Completeness completeness;
        public long decided;
        public long totalBookings;
        public long liveListings;
        public long completedBookings;
        public long reviewCount;
        public double avgRating;
    }
}