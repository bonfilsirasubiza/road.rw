package com.roadnet.repository.fantasy;

import com.roadnet.model.fantasy.FantasyInterest;
import org.springframework.data.jpa.repository.JpaRepository;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface FantasyInterestRepository extends JpaRepository<FantasyInterest, Long> {

    /** Interface projection for a grouped popularity count. */
    interface ExperienceCount {
        Long getExperienceId();
        long getCnt();
    }

    @Query("""
            select f.experienceId as experienceId, count(f) as cnt
            from FantasyInterest f
            where f.status = :status and f.experienceId in :ids
            group by f.experienceId
            """)
    List<ExperienceCount> countActiveByExperienceIds(@Param("ids") List<Long> ids,
                                                     @Param("status") FantasyInterest.FantasyInterestStatus status);

    Optional<FantasyInterest> findByUserIdAndExperienceId(Long userId, Long experienceId);

    List<FantasyInterest> findByExperienceIdAndStatus(Long experienceId, FantasyInterest.FantasyInterestStatus status);

    List<FantasyInterest> findByUserIdAndStatus(Long userId, FantasyInterest.FantasyInterestStatus status);

    long countByExperienceIdAndStatus(Long experienceId, FantasyInterest.FantasyInterestStatus status);
}
