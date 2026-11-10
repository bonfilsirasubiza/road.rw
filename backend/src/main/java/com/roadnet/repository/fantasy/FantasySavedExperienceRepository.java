package com.roadnet.repository.fantasy;

import com.roadnet.model.fantasy.FantasySavedExperience;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FantasySavedExperienceRepository extends JpaRepository<FantasySavedExperience, Long> {

    Optional<FantasySavedExperience> findByUserIdAndExperienceId(Long userId, Long experienceId);

    List<FantasySavedExperience> findByUserIdOrderByCreatedAtDesc(Long userId);

    void deleteByUserIdAndExperienceId(Long userId, Long experienceId);

    long countByExperienceId(Long experienceId);
}
