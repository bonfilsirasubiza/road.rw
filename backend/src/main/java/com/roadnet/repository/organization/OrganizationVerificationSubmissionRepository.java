package com.roadnet.repository.organization;

import com.roadnet.model.organization.OrganizationVerificationSubmission;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface OrganizationVerificationSubmissionRepository extends JpaRepository<OrganizationVerificationSubmission, Long> {

    List<OrganizationVerificationSubmission> findByOrganizationIdOrderBySubmittedAtDesc(Long organizationId);
}