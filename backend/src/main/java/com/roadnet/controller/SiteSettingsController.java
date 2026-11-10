package com.roadnet.controller;

import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.SiteSettingsService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Platform appearance and landing content.
 *
 * <p>The public read is unauthenticated because the marketing page renders
 * before sign-in. Writes are SuperAdmin-only and audited.
 */
@RestController
public class SiteSettingsController {

    private final SiteSettingsService siteSettingsService;

    public SiteSettingsController(SiteSettingsService siteSettingsService) {
        this.siteSettingsService = siteSettingsService;
    }

    /** Unauthenticated: branding, layout and hero content for the landing page. */
    @GetMapping("/api/public/site-settings")
    public ResponseEntity<Map<String, Object>> publicSettings() {
        return ResponseEntity.ok(Map.of("values", siteSettingsService.getPublicValues()));
    }

    @GetMapping("/api/admin/site-settings")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<Map<String, Object>> allSettings() {
        return ResponseEntity.ok(siteSettingsService.getAll());
    }

    @PutMapping("/api/admin/site-settings")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<Map<String, Object>> updateSettings(@RequestBody Map<String, Object> payload,
                                                              HttpServletRequest http) {
        return ResponseEntity.ok(siteSettingsService.update(payload, currentAdminId(), http.getRemoteAddr()));
    }

    @PostMapping("/api/admin/site-settings/reset")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<Map<String, Object>> resetSettings(@RequestBody Map<String, Object> payload,
                                                            HttpServletRequest http) {
        List<String> keys = new ArrayList<>();
        Object raw = payload == null ? null : payload.get("keys");
        if (raw instanceof List<?> list) {
            for (Object item : list) {
                if (item != null) {
                    keys.add(item.toString());
                }
            }
        } else if (raw != null) {
            keys.add(raw.toString());
        }
        return ResponseEntity.ok(siteSettingsService.reset(keys, currentAdminId(), http.getRemoteAddr()));
    }

    private Long currentAdminId() {
        User admin = CurrentUser.get();
        if (admin == null) {
            throw new ApiException("Not authenticated", HttpStatus.UNAUTHORIZED);
        }
        return admin.getId();
    }
}
