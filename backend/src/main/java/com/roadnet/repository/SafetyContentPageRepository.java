package com.roadnet.repository;

import com.roadnet.model.SafetyContentPage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface SafetyContentPageRepository extends JpaRepository<SafetyContentPage, Long> {
    Optional<SafetyContentPage> findBySlug(String slug);
}
