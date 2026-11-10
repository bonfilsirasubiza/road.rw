package com.roadnet.repository;

import com.roadnet.model.ProhibitedKeyword;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ProhibitedKeywordRepository extends JpaRepository<ProhibitedKeyword, Long> {
    Optional<ProhibitedKeyword> findByKeyword(String keyword);
}
