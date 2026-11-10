package com.roadnet.repository.fantasy;

import com.roadnet.model.fantasy.FantasyCategory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FantasyCategoryRepository extends JpaRepository<FantasyCategory, Long> {

    Optional<FantasyCategory> findBySlug(String slug);

    List<FantasyCategory> findByActiveTrueOrderByDisplayOrderAsc();
}
