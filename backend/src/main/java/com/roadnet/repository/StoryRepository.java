package com.roadnet.repository;

import com.roadnet.model.Story;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface StoryRepository extends JpaRepository<Story, Long> {

    /** The live carousel: every story still active at {@code now}, newest first. */
    List<Story> findByActiveUntilAfterOrderByCreatedAtDesc(LocalDateTime now);

    /** A member's most recent story (for the "+" ring / own-story view). */
    Optional<Story> findFirstByAuthorIdOrderByCreatedAtDesc(Long authorId);

    List<Story> findByAuthorIdOrderByCreatedAtDesc(Long authorId);

    List<Story> deleteByActiveUntilBefore(LocalDateTime before);
}
