package com.roadnet.controller;

import com.roadnet.dto.ResolveAgeFlagRequest;
import com.roadnet.model.User;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.ComplianceService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/compliance")
@PreAuthorize("hasAnyRole('SUPER_ADMIN','TRUST_SAFETY_MODERATOR','CONTENT_MODERATOR')")
public class AdminComplianceController {

    private final ComplianceService complianceService;

    public AdminComplianceController(ComplianceService complianceService) {
        this.complianceService = complianceService;
    }

    @GetMapping("/age-flags")
    public ResponseEntity<List<Map<String, Object>>> ageFlags(@RequestParam(required = false) String status) {
        return ResponseEntity.ok(complianceService.listAgeFlags(status));
    }

    @PostMapping("/age-flags/{id}/resolve")
    public ResponseEntity<Map<String, String>> resolve(@PathVariable Long id,
                                                       @Valid @RequestBody ResolveAgeFlagRequest request,
                                                       HttpServletRequest http) {
        return ResponseEntity.ok(complianceService.resolveFlag(currentAdminId(), id,
                request.getOutcome(), request.getNote(), http.getRemoteAddr()));
    }

    @PostMapping("/age-flags/{id}/escalate")
    public ResponseEntity<Map<String, String>> escalate(@PathVariable Long id, HttpServletRequest http) {
        return ResponseEntity.ok(complianceService.escalateFlag(currentAdminId(), id, http.getRemoteAddr()));
    }

    private Long currentAdminId() {
        User admin = CurrentUser.get();
        if (admin == null) {
            throw new com.roadnet.exception.ApiException("Not authenticated", org.springframework.http.HttpStatus.UNAUTHORIZED);
        }
        return admin.getId();
    }
}