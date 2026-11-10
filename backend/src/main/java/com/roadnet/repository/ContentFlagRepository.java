package com.roadnet.repository;

import com.roadnet.model.ContentFlag;
import com.roadnet.model.enums.ContentFlagStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ContentFlagRepository extends JpaRepository<ContentFlag, Long> {
    List<ContentFlag> findAllByOrderByCreatedAtDesc();
    List<ContentFlag> findByStatusOrderByCreatedAtDesc(ContentFlagStatus status);
    List<ContentFlag> findByEntityTypeAndEntityId(String entityType, Long entityId);
}
