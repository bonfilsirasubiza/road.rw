package com.roadnet.controller;

import com.roadnet.dto.GmailMessageSummary;
import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.AuditService;
import com.roadnet.service.gmail.GmailInboxService;
import jakarta.servlet.http.HttpServletRequest;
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

/**
 * SUPER_ADMIN-only read-only Gmail inbox endpoints. Used to verify that
 * outbound verification/OTP emails were actually received by the mailbox.
 * Reads are audited. Credentials/tokens are never returned.
 */
@RestController
@RequestMapping("/api/admin/gmail")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class AdminGmailController {

    private final GmailInboxService gmailInboxService;
    private final AuditService auditService;

    public AdminGmailController(GmailInboxService gmailInboxService, AuditService auditService) {
        this.gmailInboxService = gmailInboxService;
        this.auditService = auditService;
    }

    /** Readiness facts only; never reveals secrets. */
    @GetMapping("/status")
    public ResponseEntity<Map<String, Object>> status() {
        return ResponseEntity.ok(gmailInboxService.status());
    }

    /** Starts the OAuth consent flow (returns the Google consent URL). */
    @PostMapping("/oauth/start")
    public ResponseEntity<Map<String, Object>> startOAuth(HttpServletRequest http) {
        return audit(gmailInboxService.beginOAuth(), "GMAIL_OAUTH_START", "oauth", http);
    }

    /** Persists the consent result server-side. The token is never returned. */
    @PostMapping("/oauth/callback")
    public ResponseEntity<Map<String, Object>> completeOAuth(@RequestBody Map<String, String> body,
                                                             HttpServletRequest http) {
        return audit(gmailInboxService.completeOAuth(body == null ? null : body.get("code")),
                "GMAIL_OAUTH_COMPLETE", "oauth", http);
    }

    /** Lists recent inbox messages (metadata + snippet only). */
    @GetMapping("/inbox")
    public ResponseEntity<List<GmailMessageSummary>> inbox(@RequestParam(defaultValue = "0") int max,
                                                           HttpServletRequest http) {
        List<GmailMessageSummary> result = gmailInboxService.listInbox(max);
        recordAudit("GMAIL_INBOX_READ", "inbox", Map.of("max", max), http);
        return ResponseEntity.ok(result);
    }

    /** Fetches a single inbox message summary by id. */
    @GetMapping("/inbox/{id}")
    public ResponseEntity<GmailMessageSummary> message(@PathVariable String id, HttpServletRequest http) {
        GmailMessageSummary result = gmailInboxService.getMessage(id);
        recordAudit("GMAIL_INBOX_READ", "message", Map.of("id", id), http);
        return ResponseEntity.ok(result);
    }

    private ResponseEntity<Map<String, Object>> audit(Map<String, Object> result, String action,
                                                   String entityId, HttpServletRequest http) {
        recordAudit(action, entityId, null, http);
        return ResponseEntity.ok(result);
    }

    private void recordAudit(String action, String entityId, Object afterState, HttpServletRequest http) {
        User admin = CurrentUser.get();
        if (admin == null) {
            throw new ApiException("Not authenticated", HttpStatus.UNAUTHORIZED);
        }
        auditService.record(admin.getId(), action, "GMAIL", entityId, null, afterState, http.getRemoteAddr());
    }
}