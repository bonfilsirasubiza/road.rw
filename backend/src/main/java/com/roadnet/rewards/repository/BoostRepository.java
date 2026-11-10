package com.roadnet.rewards.repository;

import com.roadnet.rewards.model.Boost;
import com.roadnet.rewards.model.BoostStatus;
import com.roadnet.rewards.model.BoostType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface BoostRepository extends JpaRepository<Boost, Long> {

    List<Boost> findByUser_IdAndStatusOrderByStartsAtDesc(Long userId, BoostStatus status);

    List<Boost> findByStatusOrderByStartsAtDesc(BoostStatus status);

    long countByUser_IdAndTypeAndStartsAtAfter(Long userId, BoostType type, LocalDateTime since);
}