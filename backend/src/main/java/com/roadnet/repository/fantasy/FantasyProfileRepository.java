package com.roadnet.repository.fantasy;

import com.roadnet.model.fantasy.FantasyProfile;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FantasyProfileRepository extends JpaRepository<FantasyProfile, Long> {

    Optional<FantasyProfile> findByUserId(Long userId);

    boolean existsByUserId(Long userId);

    List<FantasyProfile> findByActiveTrueAndPausedFalse();

    long countByActiveTrueAndPausedFalse();
}
