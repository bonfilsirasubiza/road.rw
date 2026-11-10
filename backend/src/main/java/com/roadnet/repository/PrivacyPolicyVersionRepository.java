package com.roadnet.repository;

import com.roadnet.model.PrivacyPolicyVersion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PrivacyPolicyVersionRepository extends JpaRepository<PrivacyPolicyVersion, Long> {
    List<PrivacyPolicyVersion> findAllByOrderByPublishedAtDesc();
}
