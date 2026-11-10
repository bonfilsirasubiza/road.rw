package com.roadnet.repository;

import com.roadnet.model.VerificationDocumentRegistry;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface VerificationDocumentRegistryRepository extends JpaRepository<VerificationDocumentRegistry, Long> {

    Optional<VerificationDocumentRegistry> findByIdNumberHashAndChannel(String idNumberHash, String channel);
}
