package com.roadnet.controller;

import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.ConnectionClosureService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/**
 * The mutual connection close ("divorce") API.
 *
 * <p>Separate from {@code /api/safety/unmatch}, which ends a connection
 * immediately and without asking. These endpoints are the consensual path: one
 * person asks, the other approves, declines, or asks to talk first.
 */
@RestController
@RequestMapping("/api/connection/closure")
public class ConnectionClosureController {

    private final ConnectionClosureService closureService;

    public ConnectionClosureController(ConnectionClosureService closureService) {
        this.closureService = closureService;
    }

    /** Asks the peer to approve closing the connection. */
    @PostMapping
    public ResponseEntity<Map<String, Object>> request(@RequestBody Map<String, Object> body) {
        Long connectionId = parseId(body.get("connectionId"));
        if (connectionId == null) {
            throw new ApiException("connectionId is required", HttpStatus.BAD_REQUEST);
        }
        String reason = body.get("reason") == null ? null : body.get("reason").toString();
        return ResponseEntity.ok(closureService.requestClosure(currentUserId(), connectionId, reason));
    }

    @GetMapping("/pending")
    public ResponseEntity<List<Map<String, Object>>> pending() {
        return ResponseEntity.ok(closureService.getPendingClosures(currentUserId()));
    }

    /** Read-only state for a thread: is a close request open, and who asked. */
    @GetMapping("/{connectionId}")
    public ResponseEntity<Map<String, Object>> state(@PathVariable Long connectionId) {
        return ResponseEntity.ok(closureService.getClosureState(currentUserId(), connectionId));
    }

    @PostMapping("/requests/{id}/approve")
    public ResponseEntity<Map<String, Object>> approve(@PathVariable Long id) {
        return ResponseEntity.ok(closureService.approveClosure(currentUserId(), id));
    }

    @PostMapping("/requests/{id}/decline")
    public ResponseEntity<Map<String, Object>> decline(@PathVariable Long id) {
        return ResponseEntity.ok(closureService.declineClosure(currentUserId(), id));
    }

    /** The peer prefers to talk it through: the request is withdrawn. */
    @PostMapping("/requests/{id}/suggest-chat")
    public ResponseEntity<Map<String, Object>> suggestChat(@PathVariable Long id) {
        return ResponseEntity.ok(closureService.suggestChat(currentUserId(), id));
    }

    @PostMapping("/requests/{id}/cancel")
    public ResponseEntity<Map<String, Object>> cancel(@PathVariable Long id) {
        return ResponseEntity.ok(closureService.cancelClosure(currentUserId(), id));
    }

    private Long parseId(Object value) {
        if (value == null) {
            return null;
        }
        try {
            return Long.valueOf(value.toString());
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private Long currentUserId() {
        User me = CurrentUser.get();
        if (me == null) {
            throw new ApiException("Not authenticated", HttpStatus.UNAUTHORIZED);
        }
        return me.getId();
    }
}
