package com.roadnet.repository.fantasy;

import com.roadnet.model.fantasy.FantasyCollection;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FantasyCollectionRepository extends JpaRepository<FantasyCollection, Long> {

    List<FantasyCollection> findByUserIdOrderByUpdatedAtDesc(Long userId);

    Optional<FantasyCollection> findByIdAndUserId(Long id, Long userId);

    long countByUserId(Long userId);
}
