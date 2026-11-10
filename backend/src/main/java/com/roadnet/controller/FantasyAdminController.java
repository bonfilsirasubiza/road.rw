package com.roadnet.controller;

import com.roadnet.dto.fantasy.FantasyExperienceResponse;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.FantasyService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/**
 * Super Admin moderation for the Fantasy Centre: the pending-review queue,
 * approve/reject/remove/restore (all audited), and the feature flag that gates
 * the adult category. Role-gated to SUPER_ADMIN.
 */
@RestController
@RequestMapping("/api/admin/fantasy")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class FantasyAdminController {

    private final FantasyService fantasy;

    public FantasyAdminController(FantasyService fantasy) {
        this.fantasy = fantasy;
    }

    @GetMapping("/moderation/queue")
    public List<FantasyExperienceResponse> queue() {
        return fantasy.moderationQueue();
    }

    @PostMapping("/experiences/{id}/approve")
    public FantasyExperienceResponse approve(@PathVariable Long id, HttpServletRequest http) {
        return fantasy.moderate(admin(), id, true, null, http.getRemoteAddr());
    }

    @PostMapping("/experiences/{id}/reject")
    public FantasyExperienceResponse reject(@PathVariable Long id,
                                            @RequestBody(required = false) Map<String, String> body,
                                            HttpServletRequest http) {
        String reason = body == null ? null : body.get("reason");
        return fantasy.moderate(admin(), id, false, reason, http.getRemoteAddr());
    }

    @PostMapping("/experiences/{id}/remove")
    public FantasyExperienceResponse remove(@PathVariable Long id,
                                            @RequestBody(required = false) Map<String, String> body,
                                            HttpServletRequest http) {
        String reason = body == null ? null : body.get("reason");
        return fantasy.remove(admin(), id, reason, http.getRemoteAddr());
    }

    @PostMapping("/experiences/{id}/restore")
    public FantasyExperienceResponse restore(@PathVariable Long id, HttpServletRequest http) {
        return fantasy.restoreAsAdmin(admin(), id, http.getRemoteAddr());
    }

    @GetMapping("/adult-flag")
    public Map<String, Object> adultFlag() {
        return Map.of("enabled", fantasy.adultFlagEnabled(), "key", FantasyService.ADULT_CATEGORY_FLAG);
    }

    @PutMapping("/adult-flag")
    public Map<String, Object> setAdultFlag(@RequestBody Map<String, Boolean> body, HttpServletRequest http) {
        boolean enabled = Boolean.TRUE.equals(body.get("enabled"));
        fantasy.setAdultCategoryFlag(admin(), enabled, http.getRemoteAddr());
        return Map.of("enabled", enabled, "key", FantasyService.ADULT_CATEGORY_FLAG);
    }

    private com.roadnet.model.User admin() {
        return CurrentUser.get();
    }
}
