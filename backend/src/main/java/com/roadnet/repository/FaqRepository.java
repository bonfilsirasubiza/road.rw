package com.roadnet.repository;

import com.roadnet.model.Faq;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface FaqRepository extends JpaRepository<Faq, Long> {

    List<Faq> findByDeletedAtIsNullOrderBySortOrderAscIdAsc();

    List<Faq> findByDeletedAtIsNullAndPublishedTrueOrderBySortOrderAscIdAsc();
}
