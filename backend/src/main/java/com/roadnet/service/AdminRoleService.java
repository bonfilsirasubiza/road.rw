package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.AdminRole;
import com.roadnet.repository.AdminRoleRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class AdminRoleService {

    private final AdminRoleRepository adminRoleRepository;
    private final AuditService auditService;

    public AdminRoleService(AdminRoleRepository adminRoleRepository, AuditService auditService) {
        this.adminRoleRepository = adminRoleRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listRoles() {
        return adminRoleRepository.findAll().stream().map(this::toMap).toList();
    }

    @Transactional
    public Map<String, Object> createRole(Map<String, Object> payload, Long adminUserId, String ip) {
        String name = String.valueOf(payload.getOrDefault("name", ""));
        if (name.isBlank()) throw new ApiException("Role name is required", HttpStatus.BAD_REQUEST);
        if (adminRoleRepository.existsByName(name)) {
            throw new ApiException("Role name already exists: " + name, HttpStatus.CONFLICT);
        }
        AdminRole role = new AdminRole();
        role.setName(name);
        role.setPermissions(String.valueOf(payload.getOrDefault("permissions", "{}")));
        role.setDescription(String.valueOf(payload.getOrDefault("description", "")));
        role = adminRoleRepository.save(role);
        auditService.record(adminUserId, "CREATE_ROLE", "ADMIN_ROLE", String.valueOf(role.getId()),
                null, Map.of("name", name), ip);
        return toMap(role);
    }

    @Transactional
    public Map<String, Object> updateRole(Long id, Map<String, Object> payload, Long adminUserId, String ip) {
        AdminRole role = adminRoleRepository.findById(id)
                .orElseThrow(() -> new ApiException("Role not found: " + id, HttpStatus.NOT_FOUND));
        Map<String, Object> before = toMap(role);
        if (payload.containsKey("name")) role.setName(String.valueOf(payload.get("name")));
        if (payload.containsKey("permissions")) role.setPermissions(String.valueOf(payload.get("permissions")));
        if (payload.containsKey("description")) role.setDescription(String.valueOf(payload.get("description")));
        role = adminRoleRepository.save(role);
        auditService.record(adminUserId, "UPDATE_ROLE", "ADMIN_ROLE", String.valueOf(id),
                before, toMap(role), ip);
        return toMap(role);
    }

    @Transactional
    public void deleteRole(Long id, Long adminUserId, String ip) {
        AdminRole role = adminRoleRepository.findById(id)
                .orElseThrow(() -> new ApiException("Role not found: " + id, HttpStatus.NOT_FOUND));
        Map<String, Object> before = toMap(role);
        adminRoleRepository.deleteById(id);
        auditService.record(adminUserId, "DELETE_ROLE", "ADMIN_ROLE", String.valueOf(id),
                before, null, ip);
    }

    private Map<String, Object> toMap(AdminRole r) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", r.getId());
        m.put("name", r.getName());
        m.put("permissions", r.getPermissions());
        m.put("description", r.getDescription());
        return m;
    }
}
