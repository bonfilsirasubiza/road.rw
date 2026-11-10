package com.roadnet.repository;

import com.roadnet.model.ImageModeration;
import com.roadnet.model.enums.ModerationStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ImageModerationRepository extends JpaRepository<ImageModeration, Long> {

    List<ImageModeration> findByUserIdOrderByCreatedAtDesc(Long userId);

    @Query("SELECT m FROM ImageModeration m WHERE m.status = :status")
    List<ImageModeration> findByStatus(ModerationStatus status);

    @Query("SELECT m FROM ImageModeration m WHERE m.imageUrl = :url")
    ImageModeration findByImageUrl(String url);
}