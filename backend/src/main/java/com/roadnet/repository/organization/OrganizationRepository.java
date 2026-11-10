package com.roadnet.repository.organization;

import com.roadnet.model.organization.Organization;
import com.roadnet.model.organization.OrganizationStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface OrganizationRepository extends JpaRepository<Organization, Long> {

    Optional<Organization> findByOwnerUserId(Long ownerUserId);

    boolean existsByOwnerUserId(Long ownerUserId);

    List<Organization> findByStatus(OrganizationStatus status);

    List<Organization> findAllByOrderByBusinessNameAsc();
}