package com.roadnet.repository;

import com.roadnet.model.GeoMatchModeConfig;
import com.roadnet.model.enums.GeoMatchMode;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface GeoMatchModeConfigRepository extends JpaRepository<GeoMatchModeConfig, Long> {
    List<GeoMatchModeConfig> findAllByOrderByIdAsc();
    Optional<GeoMatchModeConfig> findByMode(GeoMatchMode mode);
}
