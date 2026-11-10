package com.roadnet.repository;

import com.roadnet.model.CompatibilityWeightSet;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CompatibilityWeightSetRepository extends JpaRepository<CompatibilityWeightSet, Long> {
    List<CompatibilityWeightSet> findAllByOrderByCreatedAtDesc();
    Optional<CompatibilityWeightSet> findByActiveTrue();
}
