package com.roadnet.controller;

import com.roadnet.dto.WeightSetRequest;
import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.MatchingService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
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
@RequestMapping("/api/admin/matching")
@PreAuthorize("hasAnyRole('SUPER_ADMIN','TRUST_SAFETY_MODERATOR','ANALYST_READONLY')")
public class MatchingController {

    private final MatchingService matchingService;

    public MatchingController(MatchingService matchingService) {
        this.matchingService = matchingService;
    }

    @GetMapping("/weight-sets")
    public ResponseEntity<List<Map<String, Object>>> weightSets() {
        return ResponseEntity.ok(matchingService.listWeightSets());
    }

    @PostMapping("/weight-sets")
    public ResponseEntity<Map<String, Object>> createWeightSet(@Valid @RequestBody WeightSetRequest request, HttpServletRequest http) {
        return ResponseEntity.ok(matchingService.createWeightSet(currentAdminId(), request, http.getRemoteAddr()));
    }

    @PostMapping("/weight-sets/{id}/activate")
    public ResponseEntity<Map<String, Object>> activateWeightSet(@PathVariable Long id, HttpServletRequest http) {
        return ResponseEntity.ok(matchingService.activateWeightSet(currentAdminId(), id, http.getRemoteAddr()));
    }

    @GetMapping("/stats")
    public ResponseEntity<Map<String, Object>> stats() {
        return ResponseEntity.ok(matchingService.stats());
    }

    @GetMapping("/recent")
    public ResponseEntity<List<Map<String, Object>>> recent() {
        return ResponseEntity.ok(matchingService.recentMatches());
    }

    @GetMapping("/spot-check")
    public ResponseEntity<Map<String, Object>> spotCheck(@RequestParam Long userIdA, @RequestParam Long userIdB) {
        return ResponseEntity.ok(matchingService.spotCheck(userIdA, userIdB));
    }

    @GetMapping("/complaints")
    public ResponseEntity<List<Map<String, Object>>> complaints() {
        return ResponseEntity.ok(matchingService.listComplaints());
    }

    @PostMapping("/complaints/{id}/resolve")
    public ResponseEntity<Map<String, String>> resolveComplaint(@PathVariable Long id, HttpServletRequest http) {
        return ResponseEntity.ok(matchingService.resolveComplaint(currentAdminId(), id, http.getRemoteAddr()));
    }

    @GetMapping("/policy-audit-log")
    public ResponseEntity<List<Map<String, Object>>> policyAuditLog() {
        return ResponseEntity.ok(matchingService.policyAuditLog());
    }

    private Long currentAdminId() {
        User admin = CurrentUser.get();
        if (admin == null) {
            throw new ApiException("Not authenticated", HttpStatus.UNAUTHORIZED);
        }
        return admin.getId();
    }
}
