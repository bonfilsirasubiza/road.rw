package com.roadnet.controller;

import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.ContentService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Landing/marketing content editing.
 *
 * <p>Restricted to SUPER_ADMIN. A CONTENT_MODERATOR moderates member posts on
 * the separate {@code /content/posts} routes; changing what the public sees on
 * the landing page is a super-admin action because it is unreviewed and instant.
 */
@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class AdminContentController {

    private final ContentService contentService;

    public AdminContentController(ContentService contentService) {
        this.contentService = contentService;
    }

    @GetMapping("/content/posts")
    public ResponseEntity<Page<Map<String, Object>>> listPosts(
            @RequestParam(required = false) String type,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(contentService.listPosts(type, page, size));
    }

    @PostMapping("/content/posts")
    public ResponseEntity<Map<String, Object>> createPost(@RequestBody Map<String, Object> body,
                                                           HttpServletRequest http) {
        return ResponseEntity.ok(contentService.createPost(body, currentAdminId(), http.getRemoteAddr()));
    }

    @PutMapping("/content/posts/{id}")
    public ResponseEntity<Map<String, Object>> updatePost(@PathVariable Long id,
                                                           @RequestBody Map<String, Object> body,
                                                           HttpServletRequest http) {
        return ResponseEntity.ok(contentService.updatePost(id, body, currentAdminId(), http.getRemoteAddr()));
    }

    @DeleteMapping("/content/posts/{id}")
    public ResponseEntity<Map<String, String>> deletePost(@PathVariable Long id, HttpServletRequest http) {
        contentService.deletePost(id, currentAdminId(), http.getRemoteAddr());
        return ResponseEntity.ok(Map.of("message", "Content post deleted"));
    }

    @PostMapping("/content/posts/{id}/publish")
    public ResponseEntity<Map<String, Object>> publishPost(@PathVariable Long id, HttpServletRequest http) {
        return ResponseEntity.ok(contentService.publishPost(id, currentAdminId(), http.getRemoteAddr()));
    }

    @PostMapping("/content/posts/{id}/unpublish")
    public ResponseEntity<Map<String, Object>> unpublishPost(@PathVariable Long id, HttpServletRequest http) {
        return ResponseEntity.ok(contentService.unpublishPost(id, currentAdminId(), http.getRemoteAddr()));
    }

    // ------------------------------------------------------------------ ordering

    /**
     * Full ordered id list for a type, hidden items included, so the ordering screen
     * can show and reposition everything.
     */
    @GetMapping("/content/posts/order/{type}")
    public ResponseEntity<java.util.List<Map<String, Object>>> order(@PathVariable String type) {
        return ResponseEntity.ok(contentService.listForOrdering(type));
    }

    @PutMapping("/content/posts/order/{type}")
    public ResponseEntity<java.util.List<Map<String, Object>>> reorder(
            @PathVariable String type,
            @RequestBody Map<String, Object> body,
            HttpServletRequest http) {
        @SuppressWarnings("unchecked")
        java.util.List<Object> raw = (java.util.List<Object>) body.get("orderedIds");
        java.util.List<Long> ids = raw == null ? java.util.List.of() : raw.stream()
                .map(o -> Long.valueOf(String.valueOf(o)))
                .toList();
        return ResponseEntity.ok(contentService.reorder(type, ids, currentAdminId(), http.getRemoteAddr()));
    }

    // ------------------------------------------------------------------ hide / show

    @PostMapping("/content/posts/{id}/hide")
    public ResponseEntity<Map<String, Object>> hide(@PathVariable Long id, HttpServletRequest http) {
        return ResponseEntity.ok(contentService.setHidden(id, true, currentAdminId(), http.getRemoteAddr()));
    }

    @PostMapping("/content/posts/{id}/show")
    public ResponseEntity<Map<String, Object>> show(@PathVariable Long id, HttpServletRequest http) {
        return ResponseEntity.ok(contentService.setHidden(id, false, currentAdminId(), http.getRemoteAddr()));
    }

    // ------------------------------------------------------------------ versions

    @GetMapping("/content/posts/{id}/versions")
    public ResponseEntity<java.util.List<Map<String, Object>>> versions(@PathVariable Long id) {
        return ResponseEntity.ok(contentService.listVersions(id));
    }

    @PostMapping("/content/posts/{id}/versions/{versionNo}/revert")
    public ResponseEntity<Map<String, Object>> revert(@PathVariable Long id,
                                                      @PathVariable int versionNo,
                                                      HttpServletRequest http) {
        return ResponseEntity.ok(
                contentService.revertToVersion(id, versionNo, currentAdminId(), http.getRemoteAddr()));
    }

    // ------------------------------------------------------------------ media library

    @GetMapping("/content/media")
    public ResponseEntity<java.util.List<Map<String, Object>>> listMedia() {
        return ResponseEntity.ok(contentService.listMedia());
    }

    @PostMapping("/content/media")
    public ResponseEntity<Map<String, Object>> registerMedia(@RequestBody Map<String, Object> body) {
        return ResponseEntity.ok(contentService.registerMedia(body, currentAdminId()));
    }

    @DeleteMapping("/content/media/{id}")
    public ResponseEntity<Map<String, String>> deleteMedia(@PathVariable Long id, HttpServletRequest http) {
        contentService.deleteMedia(id, currentAdminId(), http.getRemoteAddr());
        return ResponseEntity.ok(Map.of("message", "Media asset deleted"));
    }

    private Long currentAdminId() {
        User admin = CurrentUser.get();
        if (admin == null) {
            throw new ApiException("Not authenticated", org.springframework.http.HttpStatus.UNAUTHORIZED);
        }
        return admin.getId();
    }
}
