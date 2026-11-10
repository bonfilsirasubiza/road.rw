package com.roadnet.marketplace.repository;

import com.roadnet.marketplace.model.Experience;
import com.roadnet.marketplace.model.MarketplaceCategory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ExperienceRepository extends JpaRepository<Experience, Long> {

    List<Experience> findByActiveTrueOrderByCreatedAtDesc();

    List<Experience> findByActiveTrueAndCategoryOrderByCreatedAtDesc(MarketplaceCategory category);

    List<Experience> findByActiveTrueAndCityIgnoreCaseOrderByCreatedAtDesc(String city);

    List<Experience> findByActiveTrueAndCategoryAndCityIgnoreCaseOrderByCreatedAtDesc(MarketplaceCategory category, String city);

    List<Experience> findByProviderUserIdOrderByCreatedAtDesc(Long providerUserId);

    long countByActiveTrueAndCityIgnoreCase(String city);
}