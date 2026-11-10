package com.roadnet.repository;

import com.roadnet.model.Interest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface InterestRepository extends JpaRepository<Interest, Long> {

    List<Interest> findAllByOrderByNameAsc();

    Optional<Interest> findByNameIgnoreCase(String name);

    List<Interest> findByNameContainingIgnoreCaseOrderByNameAsc(String name);

    boolean existsByNameIgnoreCase(String name);

    List<Interest> findByNameIgnoreCaseIn(Collection<String> names);
}