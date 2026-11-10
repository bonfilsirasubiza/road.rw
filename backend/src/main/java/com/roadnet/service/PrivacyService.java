package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.ConsentLog;
import com.roadnet.model.DataAccessRequest;
import com.roadnet.model.PrivacyPolicyVersion;
import com.roadnet.model.enums.DataRequestStatus;
import com.roadnet.model.enums.DataRequestType;
import com.roadnet.repository.ConsentLogRepository;
import com.roadnet.repository.DataAccessRequestRepository;
import com.roadnet.repository.PrivacyPolicyVersionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
public class PrivacyService {

    private final DataAccessRequestRepository dataRequestRepository;
    private final ConsentLogRepository consentLogRepository;
    private final PrivacyPolicyVersionRepository policyVersionRepository;
    private final AuditService auditService;

    public PrivacyService(DataAccessRequestRepository dataRequestRepository,
                          ConsentLogRepository consentLogRepository,
                          PrivacyPolicyVersionRepository policyVersionRepository,
                          AuditService auditService) {
        this.dataRequestRepository = dataRequestRepository;
        this.consentLogRepository = consentLogRepository;
        this.policyVersionRepository = policyVersionRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<DataAccessRequest> listDataRequests(String type) {
        if (type != null && !type.isBlank()) {
            try {
                return dataRequestRepository.findByTypeOrderByRequestedAtDesc(DataRequestType.valueOf(type.toUpperCase()));
            } catch (IllegalArgumentException ignored) {}
        }
        return dataRequestRepository.findAllByOrderByRequestedAtDesc();
    }

    @Transactional
    public Map<String, String> completeDataRequest(Long adminUserId, Long requestId, String ip) {
        DataAccessRequest req = dataRequestRepository.findById(requestId)
                .orElseThrow(() -> new ApiException("Data request not found", HttpStatus.NOT_FOUND));
        req.setStatus(DataRequestStatus.COMPLETED);
        req.setCompletedAt(LocalDateTime.now());
        dataRequestRepository.save(req);
        auditService.record(adminUserId, "COMPLETE_DATA_REQUEST", "DATA_ACCESS_REQUEST",
                String.valueOf(requestId), Map.of("status", "PENDING"), Map.of("status", "COMPLETED"), ip);
        return Map.of("status", "COMPLETED");
    }

    @Transactional
    public Map<String, String> denyDataRequest(Long adminUserId, Long requestId, String ip) {
        DataAccessRequest req = dataRequestRepository.findById(requestId)
                .orElseThrow(() -> new ApiException("Data request not found", HttpStatus.NOT_FOUND));
        req.setStatus(DataRequestStatus.DENIED);
        req.setCompletedAt(LocalDateTime.now());
        dataRequestRepository.save(req);
        auditService.record(adminUserId, "DENY_DATA_REQUEST", "DATA_ACCESS_REQUEST",
                String.valueOf(requestId), Map.of("status", "PENDING"), Map.of("status", "DENIED"), ip);
        return Map.of("status", "DENIED");
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> visibilityAudit() {
        return List.of(
                Map.of("scope", "Profile visibility", "status", "ACTIVE", "lastChecked", LocalDateTime.now().toString()),
                Map.of("scope", "Photo visibility", "status", "ACTIVE", "lastChecked", LocalDateTime.now().toString()),
                Map.of("scope", "Location sharing", "status", "ACTIVE", "lastChecked", LocalDateTime.now().toString()),
                Map.of("scope", "Activity status", "status", "ACTIVE", "lastChecked", LocalDateTime.now().toString())
        );
    }

    @Transactional(readOnly = true)
    public List<PrivacyPolicyVersion> listPolicyVersions() {
        return policyVersionRepository.findAllByOrderByPublishedAtDesc();
    }

    @Transactional
    public PrivacyPolicyVersion createPolicyVersion(Long adminUserId, PrivacyPolicyVersion version, String ip) {
        PrivacyPolicyVersion saved = policyVersionRepository.save(version);
        auditService.record(adminUserId, "CREATE_POLICY_VERSION", "PRIVACY_POLICY",
                String.valueOf(saved.getId()), null, Map.of("version", saved.getVersion()), ip);
        return saved;
    }

    @Transactional
    public PrivacyPolicyVersion publishPolicyVersion(Long adminUserId, Long versionId, String ip) {
        PrivacyPolicyVersion version = policyVersionRepository.findById(versionId)
                .orElseThrow(() -> new ApiException("Policy version not found", HttpStatus.NOT_FOUND));
        version.setPublishedAt(LocalDateTime.now());
        PrivacyPolicyVersion saved = policyVersionRepository.save(version);
        auditService.record(adminUserId, "PUBLISH_POLICY_VERSION", "PRIVACY_POLICY",
                String.valueOf(versionId), null, Map.of("version", saved.getVersion()), ip);
        return saved;
    }

    @Transactional(readOnly = true)
    public List<ConsentLog> listConsentLogs(Long userId) {
        if (userId != null) {
            return consentLogRepository.findByUserIdOrderByAcceptedAtDesc(userId);
        }
        return consentLogRepository.findAll();
    }
}
