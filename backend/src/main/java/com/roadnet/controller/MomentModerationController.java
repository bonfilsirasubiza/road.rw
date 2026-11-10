package com.roadnet.controller;

import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.MomentModerationService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/admin/moments")
@PreAuthorize("hasAnyRole('SUPER_ADMIN','TRUST_SAFETY_MODERATOR','CONTENT_MODERATOR','ANALYST_READONLY')")
public class MomentModerationController {

    private final MomentModerationService service;

    public MomentModerationController(MomentModerationService service) {
        this.service = service;
    }

    @GetMapping("/queue")
    public ResponseEntity<?> queue(@RequestParam(defaultValue = "new") String type) {
        return ResponseEntity.ok(service.queue(type));
    }

    @PostMapping("/{id}/approve")
    public ResponseEntity<Map<String, Object>> approve(@PathVariable Long id, HttpServletRequest http) {
        return ResponseEntity.ok(service.approve(currentAdminId(), id, http.getRemoteAddr()));
    }

    @PostMapping("/{id}/remove")
    public ResponseEntity<Map<String, Object>> remove(@PathVariable Long id,
                                                      @RequestBody(required = false) Map<String, String> body,
                                                      HttpServletRequest http) {
        String reason = body == null ? null : body.get("reason");
        return ResponseEntity.ok(service.removeMoment(currentAdminId(), id, reason, http.getRemoteAddr()));
    }

    @DeleteMapping("/comments/{id}")
    public ResponseEntity<Map<String, Object>> removeComment(@PathVariable Long id, HttpServletRequest http) {
        return ResponseEntity.ok(service.removeComment(currentAdminId(), id, http.getRemoteAddr()));
    }

    @DeleteMapping("/reactions/{id}")
    public ResponseEntity<Map<String, Object>> removeReaction(@PathVariable Long id, HttpServletRequest http) {
        return ResponseEntity.ok(service.removeReaction(currentAdminId(), id, http.getRemoteAddr()));
    }

    @GetMapping("/trending")
    public ResponseEntity<?> trending() {
        return ResponseEntity.ok(service.trending());
    }

    @GetMapping("/repeat-offenders")
    public ResponseEntity<?> repeatOffenders() {
        return ResponseEntity.ok(service.repeatOffenders());
    }

    @GetMapping("/content-flags")
    public ResponseEntity<?> contentFlags() {
        return ResponseEntity.ok(service.contentFlagQueue());
    }

    @PostMapping("/content-flags/{id}/review")
    public ResponseEntity<Map<String, Object>> reviewFlag(@PathVariable Long id,
                                                          @RequestBody(required = false) Map<String, String> body,
                                                          HttpServletRequest http) {
        boolean dismiss = body != null && Boolean.TRUE.equals(Boolean.valueOf(body.get("dismiss")));
        return ResponseEntity.ok(service.reviewContentFlag(currentAdminId(), id, dismiss, http.getRemoteAddr()));
    }

    private Long currentAdminId() {
        User admin = CurrentUser.get();
        if (admin == null) throw new ApiException("Not authenticated", HttpStatus.UNAUTHORIZED);
        return admin.getId();
    }
}
