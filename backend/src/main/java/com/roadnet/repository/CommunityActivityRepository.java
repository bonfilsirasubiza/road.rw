package com.roadnet.repository;

import com.roadnet.model.CommunityActivity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface CommunityActivityRepository extends JpaRepository<CommunityActivity, Long> {

    List<CommunityActivity> findByDeletedAtIsNullOrderByEventDateAscIdAsc();

    List<CommunityActivity> findByDeletedAtIsNullAndActiveTrueOrderByEventDateAscIdAsc();

    List<CommunityActivity> findByDeletedAtIsNullAndActiveTrueAndEventDateAfterOrderByEventDateAscIdAsc(LocalDateTime now);
}
