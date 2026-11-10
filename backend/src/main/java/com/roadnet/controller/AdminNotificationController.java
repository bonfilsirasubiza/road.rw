package com.roadnet.controller;

import com.roadnet.model.Broadcast;
import com.roadnet.model.NotificationTemplate;
import com.roadnet.model.User;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.NotificationService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/notifications")
@PreAuthorize("hasAnyRole('SUPER_ADMIN','FINANCE_ADMIN','CONTENT_MODERATOR')")
public class AdminNotificationController {

    private final NotificationService notificationService;

    public AdminNotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping("/templates")
    public ResponseEntity<List<NotificationTemplate>> listTemplates() {
        return ResponseEntity.ok(notificationService.listTemplates());
    }

    @PostMapping("/templates")
    public ResponseEntity<NotificationTemplate> saveTemplate(
            @RequestBody NotificationTemplate template, HttpServletRequest http) {
        return ResponseEntity.ok(notificationService.saveTemplate(currentAdminId(), template, http.getRemoteAddr()));
    }

    @PutMapping("/templates/{id}")
    public ResponseEntity<NotificationTemplate> updateTemplate(
            @PathVariable Long id, @RequestBody NotificationTemplate template, HttpServletRequest http) {
        template.setId(id);
        return ResponseEntity.ok(notificationService.saveTemplate(currentAdminId(), template, http.getRemoteAddr()));
    }

    @GetMapping("/logs")
    public ResponseEntity<Map<String, Object>> listLogs(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String eventType,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(notificationService.listLogs(status, eventType, page, size));
    }

    @GetMapping("/broadcasts")
    public ResponseEntity<List<Broadcast>> listBroadcasts() {
        return ResponseEntity.ok(notificationService.listBroadcasts());
    }

    @PostMapping("/broadcasts")
    public ResponseEntity<Broadcast> createBroadcast(
            @RequestBody Broadcast broadcast, HttpServletRequest http) {
        return ResponseEntity.ok(notificationService.createBroadcast(currentAdminId(), broadcast, http.getRemoteAddr()));
    }

    @PostMapping("/broadcasts/{id}/send")
    public ResponseEntity<Broadcast> sendBroadcast(@PathVariable Long id, HttpServletRequest http) {
        return ResponseEntity.ok(notificationService.sendBroadcast(currentAdminId(), id, http.getRemoteAddr()));
    }

    @GetMapping("/stats")
    public ResponseEntity<Map<String, Object>> stats() {
        return ResponseEntity.ok(notificationService.getNotificationStats());
    }

    private Long currentAdminId() {
        User admin = CurrentUser.get();
        if (admin == null) {
            throw new com.roadnet.exception.ApiException("Not authenticated", org.springframework.http.HttpStatus.UNAUTHORIZED);
        }
        return admin.getId();
    }
}
