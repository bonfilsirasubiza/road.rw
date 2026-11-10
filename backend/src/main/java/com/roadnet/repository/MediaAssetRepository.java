package com.roadnet.repository;

import com.roadnet.model.MediaAsset;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MediaAssetRepository extends JpaRepository<MediaAsset, Long> {

    List<MediaAsset> findAllByOrderByCreatedAtDesc();

    Optional<MediaAsset> findByStorageKey(String storageKey);

    boolean existsByStorageKey(String storageKey);
}