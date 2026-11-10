package com.roadnet.dto.organization;

import com.roadnet.dto.provider.ReviewResponse;

import java.util.List;

public class OrganizationReviewsResponse {

    private long totalReviews;
    private double averageRating;
    private List<ReviewWithProfile> reviews;

    public long getTotalReviews() {
        return totalReviews;
    }

    public void setTotalReviews(long totalReviews) {
        this.totalReviews = totalReviews;
    }

    public double getAverageRating() {
        return averageRating;
    }

    public void setAverageRating(double averageRating) {
        this.averageRating = averageRating;
    }

    public List<ReviewWithProfile> getReviews() {
        return reviews;
    }

    public void setReviews(List<ReviewWithProfile> reviews) {
        this.reviews = reviews;
    }

    public static class ReviewWithProfile {
        private Long profileId;
        private String profileName;
        private ReviewResponse review;

        public Long getProfileId() {
            return profileId;
        }

        public void setProfileId(Long profileId) {
            this.profileId = profileId;
        }

        public String getProfileName() {
            return profileName;
        }

        public void setProfileName(String profileName) {
            this.profileName = profileName;
        }

        public ReviewResponse getReview() {
            return review;
        }

        public void setReview(ReviewResponse review) {
            this.review = review;
        }
    }
}