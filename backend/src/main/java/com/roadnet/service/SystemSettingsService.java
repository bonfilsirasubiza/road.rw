package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.FeatureFlag;
import com.roadnet.model.IntegrationCredential;
import com.roadnet.model.SecurityEventLog;
import com.roadnet.model.SecuritySetting;
import com.roadnet.model.enums.Role;
import com.roadnet.repository.FeatureFlagRepository;
import com.roadnet.repository.IntegrationCredentialRepository;
import com.roadnet.repository.SecurityEventLogRepository;
import com.roadnet.repository.SecuritySettingRepository;
import com.roadnet.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class SystemSettingsService {

    private static final String[] DEFAULT_SETTING_KEYS = {
            "LOGIN_RATE_LIMIT", "INTRO_RATE_LIMIT", "API_RATE_LIMIT",
            "UPLOAD_MAX_SIZE_MB", "ALLOWED_FILE_TYPES", "AGE_GATE_MIN_AGE",
            "LIKE_PRICE", "LIKE_FREE_FREE", "LIKE_FREE_PLUS", "LIKE_FREE_GOLD", "LIKE_FREE_PLATINUM"
    };

    private final SecuritySettingRepository securitySettingRepository;
    private final SecurityEventLogRepository securityEventLogRepository;
    private final FeatureFlagRepository featureFlagRepository;
    private final IntegrationCredentialRepository integrationCredentialRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;

    public SystemSettingsService(SecuritySettingRepository securitySettingRepository,
                                  SecurityEventLogRepository securityEventLogRepository,
                                  FeatureFlagRepository featureFlagRepository,
                                  IntegrationCredentialRepository integrationCredentialRepository,
                                  UserRepository userRepository,
                                  AuditService auditService) {
        this.securitySettingRepository = securitySettingRepository;
        this.securityEventLogRepository = securityEventLogRepository;
        this.featureFlagRepository = featureFlagRepository;
        this.integrationCredentialRepository = integrationCredentialRepository;
        this.userRepository = userRepository;
        this.auditService = auditService;
    }

    // ---- Security Settings ----

    @Transactional(readOnly = true)
    public Map<String, Object> getSecuritySettings() {
        Map<String, Object> settings = new LinkedHashMap<>();
        for (String key : DEFAULT_SETTING_KEYS) {
            SecuritySetting s = securitySettingRepository.findByKey(key).orElse(null);
            settings.put(key, s != null ? s.getValue() : defaultValue(key));
        }
        return settings;
    }

    @Transactional
    public Map<String, Object> updateSecuritySettings(Map<String, Object> payload, Long adminUserId, String ip) {
        Map<String, Object> before = getSecuritySettings();
        for (String key : DEFAULT_SETTING_KEYS) {
            if (payload.containsKey(key)) {
                String val = String.valueOf(payload.get(key));
                SecuritySetting s = securitySettingRepository.findByKey(key).orElse(new SecuritySetting());
                s.setKey(key);
                s.setValue(val);
                s.setUpdatedByAdminId(adminUserId);
                securitySettingRepository.save(s);
            }
        }
        Map<String, Object> after = getSecuritySettings();
        auditService.record(adminUserId, "UPDATE_SECURITY_SETTINGS", "SECURITY_SETTING", "all",
                before, after, ip);
        return after;
    }

    // ---- Security Event Log ----

    @Transactional(readOnly = true)
    public Page<Map<String, Object>> getSecurityEventLog(int page, int size) {
        return securityEventLogRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(page, size))
                .map(this::eventToMap);
    }

    // ---- Feature Flags ----

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listFeatureFlags() {
        return featureFlagRepository.findAll().stream().map(this::flagToMap).toList();
    }

    @Transactional
    public Map<String, Object> createFeatureFlag(Map<String, Object> payload, Long adminUserId, String ip) {
        String key = String.valueOf(payload.getOrDefault("key", ""));
        if (key.isBlank()) throw new ApiException("Flag key is required", HttpStatus.BAD_REQUEST);
        if (featureFlagRepository.existsByKey(key)) {
            throw new ApiException("Flag key already exists: " + key, HttpStatus.CONFLICT);
        }
        FeatureFlag flag = new FeatureFlag();
        flag.setKey(key);
        flag.setEnabled(Boolean.TRUE.equals(payload.get("enabled")));
        flag.setDescription(String.valueOf(payload.getOrDefault("description", "")));
        flag = featureFlagRepository.save(flag);
        auditService.record(adminUserId, "CREATE_FEATURE_FLAG", "FEATURE_FLAG", String.valueOf(flag.getId()),
                null, Map.of("key", key, "enabled", flag.isEnabled()), ip);
        return flagToMap(flag);
    }

    @Transactional
    public Map<String, Object> updateFeatureFlag(Long id, Map<String, Object> payload, Long adminUserId, String ip) {
        FeatureFlag flag = featureFlagRepository.findById(id)
                .orElseThrow(() -> new ApiException("Flag not found: " + id, HttpStatus.NOT_FOUND));
        Map<String, Object> before = flagToMap(flag);
        if (payload.containsKey("enabled")) flag.setEnabled(Boolean.TRUE.equals(payload.get("enabled")));
        if (payload.containsKey("description")) flag.setDescription(String.valueOf(payload.get("description")));
        flag = featureFlagRepository.save(flag);
        auditService.record(adminUserId, "UPDATE_FEATURE_FLAG", "FEATURE_FLAG", String.valueOf(id),
                before, flagToMap(flag), ip);
        return flagToMap(flag);
    }

    // ---- Integrations ----

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listIntegrations() {
        return integrationCredentialRepository.findAll().stream().map(this::integrationToMap).toList();
    }

    @Transactional
    public Map<String, Object> createIntegration(Map<String, Object> payload, Long adminUserId, String ip) {
        String provider = String.valueOf(payload.getOrDefault("provider", ""));
        if (provider.isBlank()) throw new ApiException("Provider name is required", HttpStatus.BAD_REQUEST);
        IntegrationCredential ic = new IntegrationCredential();
        ic.setProvider(provider);
        ic.setEncryptedConfig(String.valueOf(payload.getOrDefault("encryptedConfig", "")));
        ic.setActive(Boolean.TRUE.equals(payload.getOrDefault("active", true)));
        ic = integrationCredentialRepository.save(ic);
        auditService.record(adminUserId, "CREATE_INTEGRATION", "INTEGRATION", String.valueOf(ic.getId()),
                null, Map.of("provider", provider), ip);
        return integrationToMap(ic);
    }

    @Transactional
    public Map<String, Object> updateIntegration(Long id, Map<String, Object> payload, Long adminUserId, String ip) {
        IntegrationCredential ic = integrationCredentialRepository.findById(id)
                .orElseThrow(() -> new ApiException("Integration not found: " + id, HttpStatus.NOT_FOUND));
        Map<String, Object> before = integrationToMap(ic);
        if (payload.containsKey("encryptedConfig")) ic.setEncryptedConfig(String.valueOf(payload.get("encryptedConfig")));
        if (payload.containsKey("active")) ic.setActive(Boolean.TRUE.equals(payload.get("active")));
        ic = integrationCredentialRepository.save(ic);
        auditService.record(adminUserId, "UPDATE_INTEGRATION", "INTEGRATION", String.valueOf(id),
                before, integrationToMap(ic), ip);
        return integrationToMap(ic);
    }

    @Transactional
    public void deleteIntegration(Long id, Long adminUserId, String ip) {
        IntegrationCredential ic = integrationCredentialRepository.findById(id)
                .orElseThrow(() -> new ApiException("Integration not found: " + id, HttpStatus.NOT_FOUND));
        Map<String, Object> before = integrationToMap(ic);
        integrationCredentialRepository.deleteById(id);
        auditService.record(adminUserId, "DELETE_INTEGRATION", "INTEGRATION", String.valueOf(id),
                before, null, ip);
    }

    // ---- Audit Log ----

    @Transactional(readOnly = true)
    public Page<Map<String, Object>> getAuditLog(Long adminUserId, String action, String entityType,
                                                   String dateFrom, String dateTo, int page, int size) {
        java.time.LocalDateTime from = parseDate(dateFrom);
        java.time.LocalDateTime to = parseDate(dateTo);
        return auditService.findFiltered(adminUserId, action, entityType, from, to, page, size)
                .map(a -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", a.getId());
                    m.put("adminUserId", a.getAdminUserId());
                    m.put("action", a.getAction());
                    m.put("entityType", a.getEntityType());
                    m.put("entityId", a.getEntityId());
                    m.put("beforeState", a.getBeforeState());
                    m.put("afterState", a.getAfterState());
                    m.put("ipAddress", a.getIpAddress());
                    m.put("createdAt", a.getCreatedAt());
                    return m;
                });
    }

    @Transactional(readOnly = true)
    public String exportAuditLog(Long adminUserId, String action, String entityType,
                                 String dateFrom, String dateTo) {
        java.time.LocalDateTime from = parseDate(dateFrom);
        java.time.LocalDateTime to = parseDate(dateTo);
        return auditService.exportCsv(adminUserId, action, entityType, from, to, 10000);
    }

    // ---- System summary (for Settings page right panel) ----

    @Transactional(readOnly = true)
    public Map<String, Object> getSystemSummary() {
        long activeAdmins = userRepository.findAll().stream()
                .filter(u -> u.getRole() != null && u.getRole() != Role.USER)
                .count();
        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("systemVersion", "1.0.0-part12");
        summary.put("status", "All Systems Operational");
        summary.put("activeAdmins", activeAdmins);
        summary.put("lastBackup", "Not yet configured");
        return summary;
    }

    // ---- Helpers ----

    private String defaultValue(String key) {
        return switch (key) {
            case "LOGIN_RATE_LIMIT" -> "5";
            case "INTRO_RATE_LIMIT" -> "10";
            case "API_RATE_LIMIT" -> "100";
            case "UPLOAD_MAX_SIZE_MB" -> "10";
            case "ALLOWED_FILE_TYPES" -> "jpg,png,webp,mp4";
            case "AGE_GATE_MIN_AGE" -> "18";
            default -> "";
        };
    }

    private Map<String, Object> eventToMap(SecurityEventLog e) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", e.getId());
        m.put("type", e.getType());
        m.put("details", e.getDetails());
        m.put("ipAddress", e.getIpAddress());
        m.put("createdAt", e.getCreatedAt());
        return m;
    }

    private Map<String, Object> flagToMap(FeatureFlag f) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", f.getId());
        m.put("key", f.getKey());
        m.put("enabled", f.isEnabled());
        m.put("description", f.getDescription());
        return m;
    }

    private Map<String, Object> integrationToMap(IntegrationCredential ic) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", ic.getId());
        m.put("provider", ic.getProvider());
        m.put("encryptedConfig", maskConfig(ic.getEncryptedConfig()));
        m.put("active", ic.isActive());
        m.put("createdAt", ic.getCreatedAt());
        return m;
    }

    private String maskConfig(String config) {
        if (config == null || config.length() <= 8) return "••••••••";
        return config.substring(0, 4) + "••••••••" + config.substring(config.length() - 4);
    }

    private java.time.LocalDateTime parseDate(String s) {
        if (s == null || s.isBlank()) return null;
        try {
            return java.time.LocalDateTime.parse(s);
        } catch (Exception e) {
            try {
                return java.time.LocalDate.parse(s).atStartOfDay();
            } catch (Exception e2) {
                return null;
            }
        }
    }
}
