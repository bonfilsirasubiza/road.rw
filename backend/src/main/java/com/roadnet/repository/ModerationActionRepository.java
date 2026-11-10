package com.roadnet.repository;

import com.roadnet.model.ModerationAction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ModerationActionRepository extends JpaRepository<ModerationAction, Long> {
    List<ModerationAction> findByUserIdOrderByCreatedAtDesc(Long userId);
}