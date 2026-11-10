package com.roadnet.repository;

import com.roadnet.model.Profile;
import com.roadnet.model.enums.ProfileStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ProfileRepository extends JpaRepository<Profile, Long>, JpaSpecificationExecutor<Profile> {
    List<Profile> findByStatusOrderBySubmittedAtDesc(ProfileStatus status);
    List<Profile> findByStatus(ProfileStatus status);
    Optional<Profile> findByUserId(Long userId);
    boolean existsByUserId(Long userId);
    List<Profile> findByUserIdIn(Collection<Long> userIds);
}
