package com.roadnet.repository;

import com.roadnet.model.HeroImage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface HeroImageRepository extends JpaRepository<HeroImage, Long> {

    List<HeroImage> findByDeletedAtIsNullOrderBySortOrderAscIdAsc();

    List<HeroImage> findByDeletedAtIsNullAndActiveTrueOrderBySortOrderAscIdAsc();
}
