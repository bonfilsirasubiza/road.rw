package com.roadnet.repository;

import com.roadnet.model.AuthImage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AuthImageRepository extends JpaRepository<AuthImage, Long> {

    List<AuthImage> findByDeletedAtIsNullOrderBySortOrderAscIdAsc();

    List<AuthImage> findByDeletedAtIsNullAndActiveTrueOrderBySortOrderAscIdAsc();

    List<AuthImage> findByActiveTrueOrderBySortOrderAscIdAsc();

    List<AuthImage> findAllByOrderBySortOrderAscIdAsc();

    List<AuthImage> findByPageAndDeletedAtIsNullOrderBySortOrderAscIdAsc(String page);

    List<AuthImage> findByPageAndDeletedAtIsNullAndActiveTrueOrderBySortOrderAscIdAsc(String page);
}
