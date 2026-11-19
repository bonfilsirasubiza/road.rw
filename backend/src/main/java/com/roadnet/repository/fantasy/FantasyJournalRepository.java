package com.roadnet.repository.fantasy;

import com.roadnet.model.fantasy.FantasyJournalEntry;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FantasyJournalRepository extends JpaRepository<FantasyJournalEntry, Long> {

    List<FantasyJournalEntry> findByUserIdOrderByEntryDateDescCreatedAtDesc(Long userId);

    Optional<FantasyJournalEntry> findByIdAndUserId(Long id, Long userId);

    long countByUserId(Long userId);
}
