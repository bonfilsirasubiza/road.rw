package com.roadnet.dto.provider;

import com.roadnet.dto.provider.ProviderProfileResponse.CompletenessItem;

import java.util.List;

public class ProviderDashboardResponse {

    private ProviderProfileResponse profile;
    private double completeness;
    private List<CompletenessItem> completenessItems;
    private int missingSteps;
    private int trustScore;
    private boolean verified;
    private Counts count = new Counts();
    private List<BookingResponse> upcomingBookings = List.of();
    private List<ListingResponse> pendingListings = List.of();
    private List<ListingResponse> liveListings = List.of();

    public ProviderProfileResponse getProfile() {
        return profile;
    }

    public void setProfile(ProviderProfileResponse profile) {
        this.profile = profile;
    }

    public double getCompleteness() {
        return completeness;
    }

    public void setCompleteness(double completeness) {
        this.completeness = completeness;
    }

    public List<CompletenessItem> getCompletenessItems() {
        return completenessItems;
    }

    public void setCompletenessItems(List<CompletenessItem> completenessItems) {
        this.completenessItems = completenessItems;
    }

    public int getMissingSteps() {
        return missingSteps;
    }

    public void setMissingSteps(int missingSteps) {
        this.missingSteps = missingSteps;
    }

    public int getTrustScore() {
        return trustScore;
    }

    public void setTrustScore(int trustScore) {
        this.trustScore = trustScore;
    }

    public boolean isVerified() {
        return verified;
    }

    public void setVerified(boolean verified) {
        this.verified = verified;
    }

    public Counts getCount() {
        return count;
    }

    public void setCount(Counts count) {
        this.count = count;
    }

    public List<BookingResponse> getUpcomingBookings() {
        return upcomingBookings;
    }

    public void setUpcomingBookings(List<BookingResponse> upcomingBookings) {
        this.upcomingBookings = upcomingBookings;
    }

    public List<ListingResponse> getPendingListings() {
        return pendingListings;
    }

    public void setPendingListings(List<ListingResponse> pendingListings) {
        this.pendingListings = pendingListings;
    }

    public List<ListingResponse> getLiveListings() {
        return liveListings;
    }

    public void setLiveListings(List<ListingResponse> liveListings) {
        this.liveListings = liveListings;
    }

    public static class Counts {
        private long liveListings;
        private long pendingListings;
        private long confirmedBookings;
        private long requestedBookings;
        private long completedBookings;
        private long reviews;
        private double averageRating;

        public long getLiveListings() {
            return liveListings;
        }

        public void setLiveListings(long liveListings) {
            this.liveListings = liveListings;
        }

        public long getPendingListings() {
            return pendingListings;
        }

        public void setPendingListings(long pendingListings) {
            this.pendingListings = pendingListings;
        }

        public long getConfirmedBookings() {
            return confirmedBookings;
        }

        public void setConfirmedBookings(long confirmedBookings) {
            this.confirmedBookings = confirmedBookings;
        }

        public long getRequestedBookings() {
            return requestedBookings;
        }

        public void setRequestedBookings(long requestedBookings) {
            this.requestedBookings = requestedBookings;
        }

        public long getCompletedBookings() {
            return completedBookings;
        }

        public void setCompletedBookings(long completedBookings) {
            this.completedBookings = completedBookings;
        }

        public long getReviews() {
            return reviews;
        }

        public void setReviews(long reviews) {
            this.reviews = reviews;
        }

        public double getAverageRating() {
            return averageRating;
        }

        public void setAverageRating(double averageRating) {
            this.averageRating = averageRating;
        }
    }
}