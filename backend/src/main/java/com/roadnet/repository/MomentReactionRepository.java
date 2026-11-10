package com.roadnet.repository;

import com.roadnet.model.MomentReaction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MomentReactionRepository extends JpaRepository<MomentReaction, Long> {

    List<MomentReaction> findByMomentId(Long momentId);

    Optional<MomentReaction> findByMomentIdAndUserId(Long momentId, Long userId);

    boolean existsByMomentIdAndUserId(Long momentId, Long userId);

    long countByMomentId(Long momentId);
}
