package com.roadnet.marketplace.repository;

import com.roadnet.marketplace.model.ExperienceRedemption;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ExperienceRedemptionRepository extends JpaRepository<ExperienceRedemption, Long> {

    List<ExperienceRedemption> findByUser_IdOrderByCreatedAtDesc(Long userId);

    long countByExperience_Id(Long experienceId);

    boolean existsByUser_IdAndExperience_Id(Long userId, Long experienceId);
}