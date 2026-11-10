package com.roadnet.controller;

import com.roadnet.security.CurrentUser;
import com.roadnet.service.HubJoinRequestService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.constraints.NotBlank;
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

/** Super Admin review queue for community (city hub) join requests. */
@RestController
@RequestMapping("/api/admin/hub-requests")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class AdminHubController {

    private final HubJoinRequestService requests;

    public AdminHubController(HubJoinRequestService requests) {
        this.requests = requests;
    }

    @GetMapping
    public List<Map<String, Object>> list(@RequestParam(required = false) String city) {
        return requests.listPending(city);
    }

    @PostMapping("/{id}/approve")
    public ResponseEntity<Map<String, Object>> approve(@PathVariable Long id, HttpServletRequest http) {
        return ResponseEntity.ok(requests.approve(id, CurrentUser.get().getId()));
    }

    /** Rejection always carries a reason. */
    @PostMapping("/{id}/reject")
    public ResponseEntity<Map<String, Object>> reject(@PathVariable Long id,
                                                      @RequestBody RejectBody body,
                                                      HttpServletRequest http) {
        return ResponseEntity.ok(requests.reject(id, CurrentUser.get().getId(), body.reason()));
    }

    public record RejectBody(@NotBlank String reason) {
    }
}
