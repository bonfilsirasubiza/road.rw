package com.roadnet.repository;

import com.roadnet.model.ProfileMedia;
import com.roadnet.model.enums.MediaModerationStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ProfileMediaRepository extends JpaRepository<ProfileMedia, Long> {
    List<ProfileMedia> findByProfileIdOrderByIdAsc(Long profileId);
    List<ProfileMedia> findByModerationStatusOrderByIdAsc(MediaModerationStatus status);
    List<ProfileMedia> findByAutoFlagReasonIsNotNullOrderByIdAsc();
    Optional<ProfileMedia> findByProfileIdAndId(Long profileId, Long mediaId);
}
