package com.roadnet.repository.provider;

import com.roadnet.model.provider.Review;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository("providerReviewRepository")
public interface ReviewRepository extends JpaRepository<Review, Long> {

    List<Review> findByProviderUserIdOrderByCreatedAtDesc(Long providerUserId);
}