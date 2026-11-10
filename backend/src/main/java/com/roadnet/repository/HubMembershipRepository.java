package com.roadnet.repository;

import com.roadnet.model.HubMembership;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface HubMembershipRepository extends JpaRepository<HubMembership, Long> {

    List<HubMembership> findByUserId(Long userId);

    List<HubMembership> findByCityIgnoreCase(String city);

    long countByCityIgnoreCase(String city);

    long countByUserId(Long userId);

    boolean existsByUserIdAndCityIgnoreCase(Long userId, String city);

    Optional<HubMembership> findByUserIdAndCityIgnoreCase(Long userId, String city);

    long deleteByUserIdAndCityIgnoreCase(Long userId, String city);
}
