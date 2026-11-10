package com.roadnet.controller;

import com.roadnet.dto.MediaRejectRequest;
import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.ProfileService;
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
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/media")
@PreAuthorize("hasAnyRole('SUPER_ADMIN','TRUST_SAFETY_MODERATOR','CONTENT_MODERATOR')")
public class MediaController {

    private final ProfileService profileService;

    public MediaController(ProfileService profileService) {
        this.profileService = profileService;
    }

    @GetMapping("/moderation-queue")
    public ResponseEntity<List<Map<String, Object>>> moderationQueue() {
        return ResponseEntity.ok(profileService.listMediaQueue());
    }

    @PostMapping("/{mediaId}/approve")
    public ResponseEntity<Map<String, String>> approve(@PathVariable Long mediaId, HttpServletRequest http) {
        return ResponseEntity.ok(profileService.approveMedia(currentAdminId(), mediaId, http.getRemoteAddr()));
    }

    @PostMapping("/{mediaId}/reject")
    public ResponseEntity<Map<String, String>> reject(@PathVariable Long mediaId,
                                                      @Valid @RequestBody MediaRejectRequest request,
                                                      HttpServletRequest http) {
        return ResponseEntity.ok(profileService.rejectMedia(currentAdminId(), mediaId, request.getReasonCode(), http.getRemoteAddr()));
    }

    private Long currentAdminId() {
        User admin = CurrentUser.get();
        if (admin == null) {
            throw new ApiException("Not authenticated", HttpStatus.UNAUTHORIZED);
        }
        return admin.getId();
    }
}
