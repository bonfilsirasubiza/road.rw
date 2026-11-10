package com.roadnet.repository;

import com.roadnet.model.BlockRelationship;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BlockRelationshipRepository extends JpaRepository<BlockRelationship, Long> {
    List<BlockRelationship> findAllByOrderByCreatedAtDesc();
    List<BlockRelationship> findByBlockerUserId(Long blockerUserId);
    List<BlockRelationship> findByBlockedUserId(Long blockedUserId);
    Optional<BlockRelationship> findByBlockerUserIdAndBlockedUserId(Long blocker, Long blocked);
}
