package com.roadnet.controller;

import com.roadnet.model.Report;
import com.roadnet.model.SafetyAction;
import com.roadnet.model.SafetyContentPage;
import com.roadnet.model.User;
import com.roadnet.model.enums.SafetyActionType;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.SafetyService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/safety")
@PreAuthorize("hasAnyRole('SUPER_ADMIN','TRUST_SAFETY_MODERATOR')")
public class AdminSafetyController {

    private final SafetyService safetyService;

    public AdminSafetyController(SafetyService safetyService) {
        this.safetyService = safetyService;
    }

    @GetMapping("/reports")
    public ResponseEntity<Map<String, Object>> listReports(
            @RequestParam(required = false) String severity,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String age,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(safetyService.listReports(severity, type, status, age, page, size));
    }

    @GetMapping("/reports/{id}")
    public ResponseEntity<Report> getReport(@PathVariable Long id) {
        return ResponseEntity.ok(safetyService.getReport(id));
    }

    @PostMapping("/reports/{id}/action")
    public ResponseEntity<Map<String, String>> actionOnReport(
            @PathVariable Long id,
            @RequestBody Map<String, String> body,
            HttpServletRequest http) {
        if (body.get("actionType") == null || body.get("actionType").isBlank()) {
            throw new com.roadnet.exception.ApiException("actionType is required", org.springframework.http.HttpStatus.BAD_REQUEST);
        }
        Long adminId = currentAdminId();
        return ResponseEntity.ok(safetyService.actOnReport(adminId, id,
                body.get("actionType"), body.get("notes"), http.getRemoteAddr()));
    }

    @GetMapping("/reports/{id}/actions")
    public ResponseEntity<List<SafetyAction>> getReportActions(@PathVariable Long id) {
        return ResponseEntity.ok(safetyService.getReportActions(id));
    }

    @GetMapping("/incidents/{userId}")
    public ResponseEntity<List<Report>> getIncidents(@PathVariable Long userId) {
        return ResponseEntity.ok(safetyService.getIncidentsForUser(userId));
    }

    @GetMapping("/content-pages/{slug}")
    public ResponseEntity<SafetyContentPage> getContentPage(@PathVariable String slug) {
        SafetyContentPage page = safetyService.getContentPage(slug);
        return ResponseEntity.ok(page != null ? page : new SafetyContentPage());
    }

    @PutMapping("/content-pages/{slug}")
    public ResponseEntity<SafetyContentPage> updateContentPage(
            @PathVariable String slug,
            @RequestBody SafetyContentPage body,
            HttpServletRequest http) {
        body.setSlug(slug);
        Long adminId = currentAdminId();
        return ResponseEntity.ok(safetyService.saveContentPage(body, adminId, http.getRemoteAddr()));
    }

    @GetMapping("/stats")
    public ResponseEntity<Map<String, Object>> stats() {
        return ResponseEntity.ok(safetyService.getSafetyStats());
    }

    private Long currentAdminId() {
        User admin = CurrentUser.get();
        if (admin == null) {
            throw new com.roadnet.exception.ApiException("Not authenticated", org.springframework.http.HttpStatus.UNAUTHORIZED);
        }
        return admin.getId();
    }
}
