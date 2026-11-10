package com.roadnet.controller;

import com.roadnet.dto.PartnerRejectRequest;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.PartnerAdminService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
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

@RestController
@RequestMapping("/api/admin/partners")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class AdminPartnerController {

    private final PartnerAdminService partnerService;

    public AdminPartnerController(PartnerAdminService partnerService) {
        this.partnerService = partnerService;
    }

    @GetMapping
    public List<Map<String, Object>> list(@RequestParam(required = false) String kind,
                                          @RequestParam(defaultValue = "true") Boolean pendingOnly,
                                          @RequestParam(required = false) String status) {
        return partnerService.list(kind, pendingOnly, status);
    }

    @PostMapping("/{userId}/approve")
    public ResponseEntity<Map<String, Object>> approve(@PathVariable Long userId, HttpServletRequest http) {
        return ResponseEntity.ok(partnerService.review(
                CurrentUser.get().getId(), userId, true, null, http.getRemoteAddr()));
    }

    /** Rejection always carries a reason (validated by {@link PartnerRejectRequest}). */
    @PostMapping("/{userId}/reject")
    public ResponseEntity<Map<String, Object>> reject(@PathVariable Long userId,
                                                      @Valid @RequestBody PartnerRejectRequest body,
                                                      HttpServletRequest http) {
        return ResponseEntity.ok(partnerService.review(
                CurrentUser.get().getId(), userId, false, body.getReason(), http.getRemoteAddr()));
    }
}