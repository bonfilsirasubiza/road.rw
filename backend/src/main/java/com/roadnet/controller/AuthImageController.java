package com.roadnet.controller;

import com.roadnet.model.AuthImage;
import com.roadnet.model.User;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.AuthImageService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;

@RestController
public class AuthImageController {

    private final AuthImageService authImageService;

    public AuthImageController(AuthImageService authImageService) {
        this.authImageService = authImageService;
    }

    /** Public slideshow used on Login and Register. Cached briefly, revalidated often. */
    @GetMapping("/api/auth/slides")
    public ResponseEntity<List<Map<String, Object>>> publicSlides() {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(60, TimeUnit.SECONDS).cachePublic().staleWhileRevalidate(300, TimeUnit.SECONDS))
                .body(authImageService.publicSlides());
    }

    @GetMapping("/api/admin/auth-images")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<List<AuthImage>> list() {
        return ResponseEntity.ok(authImageService.listForAdmin());
    }

    @PostMapping("/api/admin/auth-images")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<AuthImage> create(@RequestBody AuthImage body, HttpServletRequest http) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(authImageService.create(body, currentAdminId(), http.getRemoteAddr()));
    }

    @PutMapping("/api/admin/auth-images/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<AuthImage> update(@PathVariable Long id, @RequestBody AuthImage body,
                                            HttpServletRequest http) {
        return ResponseEntity.ok(authImageService.update(id, body, currentAdminId(), http.getRemoteAddr()));
    }

    @DeleteMapping("/api/admin/auth-images/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<Map<String, String>> delete(@PathVariable Long id, HttpServletRequest http) {
        return ResponseEntity.ok(authImageService.delete(id, currentAdminId(), http.getRemoteAddr()));
    }

    private Long currentAdminId() {
        User admin = CurrentUser.get();
        if (admin == null) {
            throw new com.roadnet.exception.ApiException("Not authenticated", HttpStatus.UNAUTHORIZED);
        }
        return admin.getId();
    }
}
