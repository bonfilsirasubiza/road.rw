package com.roadnet.repository.fantasy;

import com.roadnet.model.fantasy.FantasyPlan;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface FantasyPlanRepository extends JpaRepository<FantasyPlan, Long> {

    List<FantasyPlan> findByUserIdOrderByScheduledAtAsc(Long userId);

    List<FantasyPlan> findByUserIdAndScheduledAtBetweenOrderByScheduledAtAsc(
            Long userId, LocalDateTime from, LocalDateTime to);

    Optional<FantasyPlan> findByIdAndUserId(Long id, Long userId);

    long countByUserId(Long userId);

    long countByUserIdAndStatusIn(Long userId, List<FantasyPlan.PlanStatus> statuses);

    long countByUserIdAndStatusInAndScheduledAtAfter(
            Long userId, List<FantasyPlan.PlanStatus> statuses, LocalDateTime after);

    List<FantasyPlan> findTop5ByUserIdAndStatusInAndScheduledAtAfterOrderByScheduledAtAsc(
            Long userId, List<FantasyPlan.PlanStatus> statuses, LocalDateTime after);
}
