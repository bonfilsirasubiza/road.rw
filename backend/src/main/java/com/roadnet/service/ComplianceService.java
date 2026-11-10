package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.AgeComplianceFlag;
import com.roadnet.model.User;
import com.roadnet.model.enums.ComplianceFlagStatus;
import com.roadnet.model.enums.UserStatus;
import com.roadnet.repository.AgeComplianceFlagRepository;
import com.roadnet.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ComplianceService {

    private final AgeComplianceFlagRepository flagRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;

    public ComplianceService(AgeComplianceFlagRepository flagRepository,
                             UserRepository userRepository,
                             AuditService auditService) {
        this.flagRepository = flagRepository;
        this.userRepository = userRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listAgeFlags(String status) {
        List<AgeComplianceFlag> flags = (status == null || status.isBlank())
                ? flagRepository.findAllByOrderByCreatedAtDesc()
                : flagRepository.findByStatusOrderByCreatedAtAsc(status.toUpperCase());

        List<Map<String, Object>> result = new ArrayList<>();
        for (AgeComplianceFlag f : flags) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", f.getId());
            row.put("userId", f.getUserId());
            row.put("flagReason", f.getFlagReason());
            row.put("evidence", f.getEvidence());
            row.put("flagStatus", f.getStatus().name());
            row.put("createdAt", f.getCreatedAt());
            userRepository.findById(f.getUserId()).ifPresent(u -> {
                row.put("email", u.getEmail());
                row.put("displayName", u.getDisplayName());
                row.put("dob", u.getDob() == null ? null : u.getDob().toString());
                row.put("userStatus", u.getStatus().name());
                row.put("verified", u.isVerified());
            });
            result.add(row);
        }
        return result;
    }

    @Transactional
    public Map<String, String> resolveFlag(Long adminUserId, Long flagId, String outcome, String note, String ip) {
        AgeComplianceFlag flag = requireFlag(flagId);
        ComplianceFlagStatus before = flag.getStatus();
        flag.setStatus(ComplianceFlagStatus.RESOLVED);
        flagRepository.save(flag);

        if ("suspend".equalsIgnoreCase(outcome) || "ban".equalsIgnoreCase(outcome)) {
            userRepository.findById(flag.getUserId()).ifPresent(u -> {
                u.setStatus("ban".equalsIgnoreCase(outcome) ? UserStatus.BANNED : UserStatus.SUSPENDED);
                userRepository.save(u);
            });
        }

        auditService.record(adminUserId, "COMPLIANCE_RESOLVE", "AGE_COMPLIANCE_FLAG",
                String.valueOf(flagId), Map.of("status", before.name(), "outcome", outcome),
                Map.of("status", flag.getStatus().name(), "note", note), ip);
        return Map.of("action", "RESOLVED", "status", flag.getStatus().name());
    }

    @Transactional
    public Map<String, String> escalateFlag(Long adminUserId, Long flagId, String ip) {
        AgeComplianceFlag flag = requireFlag(flagId);
        ComplianceFlagStatus before = flag.getStatus();
        flag.setStatus(ComplianceFlagStatus.ESCALATED);
        flagRepository.save(flag);

        auditService.record(adminUserId, "COMPLIANCE_ESCALATE", "AGE_COMPLIANCE_FLAG",
                String.valueOf(flagId), Map.of("status", before.name()), Map.of("status", flag.getStatus().name()), ip);
        return Map.of("action", "ESCALATED", "status", flag.getStatus().name());
    }

    private AgeComplianceFlag requireFlag(Long id) {
        return flagRepository.findById(id)
                .orElseThrow(() -> new ApiException("Flag not found: " + id, HttpStatus.NOT_FOUND));
    }
}