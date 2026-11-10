package com.roadnet.repository.provider;

import com.roadnet.model.provider.VerificationSubmission;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface VerificationSubmissionRepository extends JpaRepository<VerificationSubmission, Long> {

    List<VerificationSubmission> findByProviderProfileIdOrderBySubmittedAtDesc(Long providerProfileId);
}