package com.roadnet.rewards.repository;

import com.roadnet.rewards.model.Mission;
import com.roadnet.rewards.model.MissionStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MissionRepository extends JpaRepository<Mission, Long> {

    List<Mission> findByStatusOrderByIdAsc(MissionStatus status);

    List<Mission> findByStatus(MissionStatus status);
}