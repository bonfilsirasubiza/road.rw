package com.roadnet.repository;

import com.roadnet.model.DiasporaMapping;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DiasporaMappingRepository extends JpaRepository<DiasporaMapping, Long> {
    List<DiasporaMapping> findAllByOrderByIdAsc();
    Optional<DiasporaMapping> findByOriginCountryIdAndResidenceCountryId(Long originId, Long residenceId);
}
