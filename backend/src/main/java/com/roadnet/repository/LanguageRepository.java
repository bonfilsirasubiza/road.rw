package com.roadnet.repository;

import com.roadnet.model.Language;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface LanguageRepository extends JpaRepository<Language, Long> {

    List<Language> findAllByOrderByNameAsc();

    Optional<Language> findByNameIgnoreCase(String name);

    List<Language> findByNameContainingIgnoreCaseOrderByNameAsc(String name);

    boolean existsByNameIgnoreCase(String name);

    List<Language> findByNameIgnoreCaseIn(Collection<String> names);
}