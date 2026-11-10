package com.roadnet.controller;

import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.VerificationService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/verifications")
@PreAuthorize("hasAnyRole('SUPER_ADMIN','TRUST_SAFETY_MODERATOR','CONTENT_MODERATOR','SUPPORT_AGENT')")
public class VerificationController {

    private final VerificationService verificationService;

    public VerificationController(VerificationService verificationService) {
        this.verificationService = verificationService;
    }

    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> list(@RequestParam(required = false) String channel,
                                                          @RequestParam(required = false) String status) {
        return ResponseEntity.ok(verificationService.listVerifications(channel, status));
    }

    @PostMapping("/{id}/approve")
    public ResponseEntity<Map<String, String>> approve(@PathVariable Long id, HttpServletRequest http) {
        return ResponseEntity.ok(verificationService.review(currentAdminId(), id, true, http.getRemoteAddr()));
    }

    @PostMapping("/{id}/reject")
    public ResponseEntity<Map<String, String>> reject(@PathVariable Long id, HttpServletRequest http) {
        return ResponseEntity.ok(verificationService.review(currentAdminId(), id, false, http.getRemoteAddr()));
    }

    private Long currentAdminId() {
        User admin = CurrentUser.get();
        if (admin == null) {
            throw new ApiException("Not authenticated", HttpStatus.UNAUTHORIZED);
        }
        return admin.getId();
    }
}
