package com.roadnet.repository;

import com.roadnet.model.LandingSlide;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface LandingSlideRepository extends JpaRepository<LandingSlide, Long> {

    List<LandingSlide> findByDeletedAtIsNullOrderBySortOrderAscIdAsc();

    List<LandingSlide> findByDeletedAtIsNullAndActiveTrueOrderBySortOrderAscIdAsc();
}
