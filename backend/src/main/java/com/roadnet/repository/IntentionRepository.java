package com.roadnet.repository;

import com.roadnet.model.Intention;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface IntentionRepository extends JpaRepository<Intention, Long> {
    Optional<Intention> findByName(String name);
    Optional<Intention> findByCode(String code);
}
