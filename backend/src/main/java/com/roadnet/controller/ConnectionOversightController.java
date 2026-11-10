package com.roadnet.controller;

import com.roadnet.dto.PagedResponse;
import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.ConnectionOversightService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasAnyRole('SUPER_ADMIN','TRUST_SAFETY_MODERATOR','SUPPORT_AGENT','ANALYST_READONLY')")
public class ConnectionOversightController {

    private final ConnectionOversightService service;

    public ConnectionOversightController(ConnectionOversightService service) {
        this.service = service;
    }

    @GetMapping("/introductions")
    public ResponseEntity<PagedResponse<Map<String, Object>>> introductions(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Long userId,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size) {
        return ResponseEntity.ok(service.listIntroductions(status, userId, search, page, size));
    }

    @GetMapping("/introductions/abuse-queue")
    public ResponseEntity<?> abuseQueue() {
        return ResponseEntity.ok(service.abuseQueue());
    }

    @GetMapping("/introductions/rate-limits")
    public ResponseEntity<?> rateLimits() {
        return ResponseEntity.ok(service.listRateLimits());
    }

    @PutMapping("/introductions/rate-limits")
    public ResponseEntity<Map<String, Object>> updateRateLimit(
            @RequestParam String tier,
            @RequestParam int maxPerDay,
            HttpServletRequest http) {
        return ResponseEntity.ok(service.updateRateLimit(currentAdminId(), tier, maxPerDay, http.getRemoteAddr()));
    }

    @GetMapping("/connections")
    public ResponseEntity<PagedResponse<Map<String, Object>>> connections(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size) {
        return ResponseEntity.ok(service.listConnections(status, search, page, size));
    }

    @GetMapping("/connections/lookup")
    public ResponseEntity<Map<String, Object>> lookup(@RequestParam String code) {
        return ResponseEntity.ok(service.connectionLookup(code));
    }

    @GetMapping("/connections/{id}/disputes")
    public ResponseEntity<?> disputes(@PathVariable Long id) {
        return ResponseEntity.ok(service.listDisputes(id));
    }

    @PostMapping("/connections/{id}/disputes/{disputeId}/resolve")
    public ResponseEntity<Map<String, Object>> resolveDispute(@PathVariable Long id,
                                                              @PathVariable Long disputeId,
                                                              @RequestBody(required = false) Map<String, String> body,
                                                              HttpServletRequest http) {
        String notes = body == null ? null : body.get("resolutionNotes");
        return ResponseEntity.ok(service.resolveDispute(currentAdminId(), id, disputeId, notes, http.getRemoteAddr()));
    }

    @GetMapping("/blocks")
    public ResponseEntity<?> blocks(@RequestParam(required = false) Long userId) {
        return ResponseEntity.ok(service.listBlocks(userId));
    }

    @GetMapping("/blocks/patterns")
    public ResponseEntity<?> blockPatterns() {
        return ResponseEntity.ok(service.blockPatterns());
    }

    private Long currentAdminId() {
        User admin = CurrentUser.get();
        if (admin == null) throw new ApiException("Not authenticated", HttpStatus.UNAUTHORIZED);
        return admin.getId();
    }
}
