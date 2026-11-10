package com.roadnet.repository;

import com.roadnet.model.StoryReaction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface StoryReactionRepository extends JpaRepository<StoryReaction, Long> {
    Optional<StoryReaction> findByStoryIdAndUserId(Long storyId, Long userId);
    List<StoryReaction> findByStoryId(Long storyId);
    void deleteAllByStoryId(Long storyId);
}
