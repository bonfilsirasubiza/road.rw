package com.roadnet.repository;

import com.roadnet.model.IntegrationCredential;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface IntegrationCredentialRepository extends JpaRepository<IntegrationCredential, Long> {
    Optional<IntegrationCredential> findByProvider(String provider);
}
