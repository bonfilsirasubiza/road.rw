package com.roadnet.repository;

import com.roadnet.model.ContentVersion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ContentVersionRepository extends JpaRepository<ContentVersion, Long> {

    List<ContentVersion> findByEntityAndEntityIdOrderByCreatedAtDesc(String entity, String entityId);
}
