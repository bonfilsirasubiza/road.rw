package com.roadnet.repository.provider;

import com.roadnet.model.provider.ProviderProfile;
import com.roadnet.model.provider.ProviderStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ProviderProfileRepository extends JpaRepository<ProviderProfile, Long> {

    Optional<ProviderProfile> findByUserId(Long userId);

    List<ProviderProfile> findByOrganizationId(Long organizationId);

    List<ProviderProfile> findByOrganizationIdAndStatus(Long organizationId, ProviderStatus status);

    List<ProviderProfile> findByStatus(ProviderStatus status);

    List<ProviderProfile> findByCityIgnoreCase(String city);
}