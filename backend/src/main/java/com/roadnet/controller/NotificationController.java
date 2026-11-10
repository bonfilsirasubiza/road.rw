package com.roadnet.controller;

import com.roadnet.model.User;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.NotificationService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * User-facing notification endpoints.
 *
 * <p>Every query is scoped to the authenticated principal from the security
 * context ({@link CurrentUser}); a user-id supplied by the client is never
 * trusted. Marking a notification as read verifies ownership, so one user can
 * never touch another user's notifications.
 */
@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Long userId = currentUserId();
        return ResponseEntity.ok(notificationService.getNotifications(userId, page, size));
    }

    @GetMapping("/unread-count")
    public ResponseEntity<Map<String, Long>> unreadCount() {
        return ResponseEntity.ok(Map.of("count", notificationService.getUnreadCount(currentUserId())));
    }

    /**
     * The single most recent unread notification, including its destination, so
     * the top bar bell can open the exact screen instead of the list.
     */
    @GetMapping("/latest-unread")
    public ResponseEntity<Map<String, Object>> latestUnread() {
        Long userId = currentUserId();
        return ResponseEntity.ok(notificationService.getLatestUnread(userId)
                .<Map<String, Object>>map(n -> Map.of(
                        "id", n.getId(),
                        "type", n.getType().name(),
                        "title", n.getTitle(),
                        "message", n.getMessage(),
                        "actionUrl", n.getActionUrl() == null
                                ? notificationService.defaultActionUrl(n.getType())
                                : n.getActionUrl(),
                        "createdAt", String.valueOf(n.getCreatedAt())))
                .orElseGet(() -> Map.of("notification", "")));
    }

    @PostMapping("/{id}/read")
    public ResponseEntity<Void> markRead(@PathVariable Long id) {
        notificationService.markAsRead(currentUserId(), id);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/read-all")
    public ResponseEntity<Void> markAllRead() {
        notificationService.markAllAsRead(currentUserId());
        return ResponseEntity.ok().build();
    }

    private Long currentUserId() {
        User user = CurrentUser.get();
        if (user == null) {
            throw new com.roadnet.exception.ApiException("Not authenticated",
                    org.springframework.http.HttpStatus.UNAUTHORIZED);
        }
        return user.getId();
    }
}