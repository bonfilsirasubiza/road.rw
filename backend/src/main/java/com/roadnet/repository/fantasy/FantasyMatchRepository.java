package com.roadnet.repository.fantasy;

import com.roadnet.model.fantasy.FantasyMatch;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FantasyMatchRepository extends JpaRepository<FantasyMatch, Long> {

    List<FantasyMatch> findByUserIdOrderByScoreDescUpdatedAtDesc(Long userId);

    List<FantasyMatch> findByUserIdAndStatusNotOrderByScoreDescUpdatedAtDesc(
            Long userId, FantasyMatch.MatchStatus status);

    Optional<FantasyMatch> findByUserIdAndMatchedUserId(Long userId, Long matchedUserId);

    Optional<FantasyMatch> findByIdAndUserId(Long id, Long userId);

    List<FantasyMatch> findByUserIdAndStatus(Long userId, FantasyMatch.MatchStatus status);

    long countByUserIdAndStatusIn(Long userId, List<FantasyMatch.MatchStatus> statuses);

    long countByUserIdAndStatus(Long userId, FantasyMatch.MatchStatus status);

    void deleteByUserIdAndStatus(Long userId, FantasyMatch.MatchStatus status);
}
