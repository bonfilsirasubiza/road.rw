package com.roadnet.repository;

import com.roadnet.model.ContentPost;
import com.roadnet.model.enums.ContentPostStatus;
import com.roadnet.model.enums.ContentPostType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ContentPostRepository extends JpaRepository<ContentPost, Long> {

    @Query("SELECT c FROM ContentPost c WHERE " +
            "(:type IS NULL OR c.type = :type) " +
            "ORDER BY c.createdAt DESC")
    Page<ContentPost> findFiltered(@Param("type") ContentPostType type, Pageable pageable);

    List<ContentPost> findByTypeOrderByCreatedAtDesc(ContentPostType type);
    long countByType(ContentPostType type);
    long countByStatus(ContentPostStatus status);

    /**
     * Everything of a type in curated order, hidden items included — this backs the
     * admin ordering screen, which must still list hidden posts so they can be
     * un-hidden and repositioned.
     */
    List<ContentPost> findByTypeOrderByDisplayOrderAscIdAsc(ContentPostType type);

    /**
     * The public feed: published, not hidden, in curated order. Both conditions are
     * enforced here rather than in the service so no caller can accidentally
     * serialize a draft by forgetting a filter.
     */
    @Query("SELECT c FROM ContentPost c WHERE c.type = :type " +
            "AND c.status = com.roadnet.model.enums.ContentPostStatus.PUBLISHED " +
            "AND c.hidden = false " +
            "ORDER BY c.displayOrder ASC, c.id ASC")
    List<ContentPost> findPublishedVisible(@Param("type") ContentPostType type);

    @Query("SELECT COALESCE(MAX(v.versionNo), 0) FROM ContentPostVersion v WHERE v.postId = :postId")
    int maxVersionNo(@Param("postId") Long postId);
}