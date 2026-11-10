package com.roadnet.repository.organization;

import com.roadnet.model.organization.OrganizationStaffRole;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface OrganizationStaffRoleRepository extends JpaRepository<OrganizationStaffRole, Long> {

    List<OrganizationStaffRole> findByOrganizationId(Long organizationId);

    Optional<OrganizationStaffRole> findByOrganizationIdAndUserId(Long organizationId, Long userId);

    Optional<OrganizationStaffRole> findByUserIdAndStatus(Long userId, String status);

    List<OrganizationStaffRole> findByOrganizationIdAndStatus(Long organizationId, String status);
}