package com.roadnet.repository;

import com.roadnet.model.Review;
import com.roadnet.model.enums.ReviewStatus;
import com.roadnet.model.enums.ReviewTargetType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ReviewRepository extends JpaRepository<Review, Long>, JpaSpecificationExecutor<Review> {

    static Specification<Review> filter(ReviewStatus status) {
        return (root, query, cb) -> {
            query.orderBy(cb.desc(root.get("createdAt")));
            return status != null ? cb.equal(root.get("status"), status) : cb.conjunction();
        };
    }

    List<Review> findByTargetTypeAndTargetIdOrderByCreatedAtDesc(ReviewTargetType targetType, Long targetId);

    List<Review> findByStatusOrderByCreatedAtDesc(ReviewStatus status);

    long countByStatus(ReviewStatus status);

    @Query("SELECT COALESCE(AVG(r.rating), 0) FROM Review r WHERE r.targetType = :targetType AND r.targetId = :targetId AND r.status = 'PUBLISHED'")
    Double averageRatingByTarget(@Param("targetType") ReviewTargetType targetType, @Param("targetId") Long targetId);
}
