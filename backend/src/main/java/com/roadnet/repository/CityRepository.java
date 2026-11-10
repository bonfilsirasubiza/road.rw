package com.roadnet.repository;

import com.roadnet.model.City;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CityRepository extends JpaRepository<City, Long> {

    List<City> findByCountryIdOrderByNameAsc(Long countryId);

    List<City> findByCountryIdAndNameContainingIgnoreCaseOrderByNameAsc(Long countryId, String term);

    Optional<City> findByNameIgnoreCaseAndCountryId(String name, Long countryId);

    Optional<City> findFirstByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCaseAndCountryId(String name, Long countryId);

    long countByCountryId(Long countryId);
}
