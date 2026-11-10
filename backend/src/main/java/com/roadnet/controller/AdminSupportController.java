package com.roadnet.controller;

import com.roadnet.model.User;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.SupportService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/admin/support")
@PreAuthorize("hasAnyRole('SUPER_ADMIN','SUPPORT_AGENT','TRUST_SAFETY_MODERATOR')")
public class AdminSupportController {

    private final SupportService supportService;

    public AdminSupportController(SupportService supportService) {
        this.supportService = supportService;
    }

    @GetMapping("/tickets")
    public ResponseEntity<Map<String, Object>> listTickets(
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(supportService.listTickets(status, page, size));
    }

    @PostMapping("/tickets/{id}/assign")
    public ResponseEntity<Map<String, String>> assignTicket(
            @PathVariable Long id, HttpServletRequest http) {
        Long adminId = currentAdminId();
        return ResponseEntity.ok(supportService.assignTicket(adminId, id, http.getRemoteAddr()));
    }

    @PutMapping("/tickets/{id}/status")
    public ResponseEntity<Map<String, String>> updateTicketStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> body,
            HttpServletRequest http) {
        Long adminId = currentAdminId();
        return ResponseEntity.ok(supportService.updateTicketStatus(adminId, id,
                body.get("status"), http.getRemoteAddr()));
    }

    private Long currentAdminId() {
        User admin = CurrentUser.get();
        if (admin == null) {
            throw new com.roadnet.exception.ApiException("Not authenticated", org.springframework.http.HttpStatus.UNAUTHORIZED);
        }
        return admin.getId();
    }
}
