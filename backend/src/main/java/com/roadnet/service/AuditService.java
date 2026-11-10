package com.roadnet.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.roadnet.model.AuditLog;
import com.roadnet.repository.AuditLogRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class AuditService {

    private final AuditLogRepository auditLogRepository;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public AuditService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional
    public void record(Long adminUserId, String action, String entityType, String entityId,
                       Object beforeState, Object afterState, String ipAddress) {
        AuditLog log = new AuditLog();
        log.setAdminUserId(adminUserId);
        log.setAction(action);
        log.setEntityType(entityType);
        log.setEntityId(entityId);
        log.setBeforeState(toJson(beforeState));
        log.setAfterState(toJson(afterState));
        log.setIpAddress(ipAddress);
        auditLogRepository.save(log);
    }

    @Transactional(readOnly = true)
    public List<AuditLog> findByEntity(String entityType, String entityId) {
        return auditLogRepository.findByEntityTypeAndEntityId(entityType, entityId);
    }

    @Transactional(readOnly = true)
    public Page<AuditLog> findByEntity(String entityType, String entityId, Pageable pageable) {
        return auditLogRepository.findByEntityTypeAndEntityId(entityType, entityId, pageable);
    }

    @Transactional(readOnly = true)
    public List<AuditLog> findByAdmin(Long adminUserId) {
        return auditLogRepository.findByAdminUserId(adminUserId);
    }

    @Transactional(readOnly = true)
    public Page<AuditLog> findFiltered(Long adminUserId, String action, String entityType,
                                        LocalDateTime dateFrom, LocalDateTime dateTo,
                                        int page, int size) {
        return auditLogRepository.findAll(
                AuditLogRepository.filter(adminUserId, action, entityType, dateFrom, dateTo),
                PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100)));
    }

    @Transactional(readOnly = true)
    public String exportCsv(Long adminUserId, String action, String entityType,
                            LocalDateTime dateFrom, LocalDateTime dateTo, int maxRows) {
        List<AuditLog> rows = auditLogRepository.findAll(
                AuditLogRepository.filter(adminUserId, action, entityType, dateFrom, dateTo),
                PageRequest.of(0, Math.max(Math.min(maxRows, 10000), 1))).getContent();

        String header = "id,adminUserId,action,entityType,entityId,beforeState,afterState,ipAddress,createdAt";
        String body = rows.stream()
                .map(a -> String.join(",",
                        csv(a.getId()),
                        csv(a.getAdminUserId()),
                        csv(a.getAction()),
                        csv(a.getEntityType()),
                        csv(a.getEntityId()),
                        csv(a.getBeforeState()),
                        csv(a.getAfterState()),
                        csv(a.getIpAddress()),
                        csv(a.getCreatedAt())))
                .collect(Collectors.joining("\n"));
        return header + "\n" + body;
    }

    private String csv(Object value) {
        if (value == null) {
            return "";
        }
        String s = String.valueOf(value).replace("\"", "\"\"");
        if (s.indexOf(',') >= 0 || s.indexOf('"') >= 0 || s.indexOf('\n') >= 0) {
            return "\"" + s + "\"";
        }
        return s;
    }

    private String toJson(Object value) {
        if (value == null) return null;
        try {
            return objectMapper.writeValueAsString(value);
        } catch (Exception e) {
            try {
                return objectMapper.writeValueAsString(String.valueOf(value));
            } catch (Exception ex) {
                return "\"" + String.valueOf(value).replace("\"", "\\\"") + "\"";
            }
        }
    }
}
