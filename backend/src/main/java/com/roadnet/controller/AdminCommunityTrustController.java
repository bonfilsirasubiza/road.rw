package com.roadnet.controller;

import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.model.trust.CommunityTrustEvent;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.trust.CommunityTrustService;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/trust")
@PreAuthorize("hasAnyRole('SUPER_ADMIN','TRUST_SAFETY_MODERATOR')")
public class AdminCommunityTrustController {

    private final CommunityTrustService trustService;

    public AdminCommunityTrustController(CommunityTrustService trustService) {
        this.trustService = trustService;
    }

    @PostMapping("/grant")
    public ResponseEntity<Map<String, Object>> grant(@RequestBody GrantTrustRequest request) {
        CommunityTrustEvent event = trustService.grantTrust(
                currentAdminId(), request.targetUserId, request.reason, request.factors);
        return ResponseEntity.ok(Map.of(
                "granted", true,
                "eventId", event.getId(),
                "targetUserId", event.getTargetUserId(),
                "previousTier", event.getPreviousTier(),
                "newTier", event.getNewTier()));
    }

    @PostMapping("/revoke")
    public ResponseEntity<Map<String, Object>> revoke(@RequestBody RevokeTrustRequest request) {
        CommunityTrustEvent event = trustService.revokeTrust(
                currentAdminId(), request.targetUserId, request.reason);
        return ResponseEntity.ok(Map.of(
                "revoked", true,
                "eventId", event.getId(),
                "targetUserId", event.getTargetUserId(),
                "previousTier", event.getPreviousTier(),
                "newTier", event.getNewTier()));
    }

    @GetMapping("/history/{userId}")
    public ResponseEntity<List<CommunityTrustEvent>> history(@PathVariable Long userId) {
        return ResponseEntity.ok(trustService.getTrustHistory(userId));
    }

    @GetMapping("/explain/{userId}")
    public ResponseEntity<Map<String, Object>> explain(@PathVariable Long userId) {
        return ResponseEntity.ok(trustService.getTrustExplanation(userId));
    }

    private Long currentAdminId() {
        User admin = CurrentUser.get();
        if (admin == null) {
            throw new ApiException("Not authenticated", HttpStatus.UNAUTHORIZED);
        }
        return admin.getId();
    }

    public static class GrantTrustRequest {
        public Long targetUserId;
        @NotBlank @Size(max = 1000)
        public String reason;
        public Map<String, Object> factors;
    }

    public static class RevokeTrustRequest {
        public Long targetUserId;
        @NotBlank @Size(max = 1000)
        public String reason;
    }
}