package com.roadnet.rewards.repository;

import com.roadnet.rewards.model.MissionProgress;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MissionProgressRepository extends JpaRepository<MissionProgress, Long> {

    Optional<MissionProgress> findByUser_IdAndMission_Id(Long userId, Long missionId);

    List<MissionProgress> findByUser_Id(Long userId);

    List<MissionProgress> findByUser_IdAndCompletedTrue(Long userId);
}