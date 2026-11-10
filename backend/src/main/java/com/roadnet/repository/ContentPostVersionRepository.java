package com.roadnet.repository;

import com.roadnet.model.ContentPostVersion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ContentPostVersionRepository extends JpaRepository<ContentPostVersion, Long> {

    /** Newest first — the order a history panel renders. */
    List<ContentPostVersion> findByPostIdOrderByVersionNoDesc(Long postId);

    Optional<ContentPostVersion> findByPostIdAndVersionNo(Long postId, int versionNo);

    void deleteByPostId(Long postId);
}