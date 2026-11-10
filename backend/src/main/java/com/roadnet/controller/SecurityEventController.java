package com.roadnet.controller;

import com.roadnet.dto.SecurityEventRequest;
import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.trust.RateLimiterService;
import com.roadnet.service.trust.SecurityEventService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.Set;

/**
 * Ingestion point for the client-side content-protection telemetry surfaced by
 * {@code ProtectedContent.jsx}.
 *
 * <p>Before this existed those client events (screenshot shortcut, DevTools,
 * defocus, screen share) were detected but never left the browser — there was no
 * server endpoint, so nothing was auditable. The client reports; the server
 * decides what is acceptable and stores it in {@code security_event_logs}, which
 * the trust team already reads.
 *
 * <p>Authenticated and rate-limited: a member can only file events against their
 * own account, and a noisy client cannot flood the log.
 */
@RestController
@RequestMapping("/api/security")
public class SecurityEventController {

    /** The only event types the client is known to raise; anything else is hostile. */
    private static final Set<String> ALLOWED = Set.of(
            "SCREENSHOT_ATTEMPT",
            "DEVTOOLS_OPEN",
            "PRINT_ATTEMPT",
            "WINDOW_BLUR",
            "TAB_HIDDEN",
            "SCREEN_SHARE",
            "COPY_ATTEMPT",
            "CONTEXT_MENU",
            "DRAG_ATTEMPT");

    private static final int MAX_DETAIL_ENTRIES = 20;

    private final SecurityEventService securityEventService;
    private final RateLimiterService rateLimiter;

    public SecurityEventController(SecurityEventService securityEventService,
                                   RateLimiterService rateLimiter) {
        this.securityEventService = securityEventService;
        this.rateLimiter = rateLimiter;
    }

    @PostMapping("/events")
    public ResponseEntity<Map<String, Object>> report(@Valid @RequestBody SecurityEventRequest request,
                                                      HttpServletRequest http) {
        User user = CurrentUser.get();
        if (user == null) {
            throw new ApiException("Authentication is required", HttpStatus.UNAUTHORIZED);
        }
        if (!rateLimiter.tryConsume(String.valueOf(user.getId()), "security_event")) {
            throw new ApiException("Too many security events reported. Try again later.",
                    HttpStatus.TOO_MANY_REQUESTS);
        }

        String type = request.getType().trim().toUpperCase();
        if (!ALLOWED.contains(type)) {
            throw new ApiException("Unsupported security event type: " + type, HttpStatus.BAD_REQUEST);
        }
        if (request.getDetails() != null && request.getDetails().size() > MAX_DETAIL_ENTRIES) {
            throw new ApiException("Too many detail fields", HttpStatus.BAD_REQUEST);
        }

        securityEventService.record(type, user.getId(), request.getTarget(), http.getRemoteAddr(),
                request.getDetails());

        return ResponseEntity.accepted().body(Map.of("recorded", true, "type", type));
    }
}
