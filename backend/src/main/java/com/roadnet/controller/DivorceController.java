package com.roadnet.controller;

import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.DivorceAutoAcceptScheduler;
import com.roadnet.service.DivorceService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Ending a connection ("divorce").
 *
 * <p>Four things a member can do — ask, withdraw, agree, look — plus one
 * admin-only way to run the timeout sweep on demand instead of waiting for the
 * hourly schedule. Everything is scoped to the two users on the actual
 * connection; the service rejects everyone else before any state moves.
 */
@RestController
@RequestMapping("/api")
public class DivorceController {

    private final DivorceService divorceService;
    private final DivorceAutoAcceptScheduler scheduler;

    public DivorceController(DivorceService divorceService,
                             DivorceAutoAcceptScheduler scheduler) {
        this.divorceService = divorceService;
        this.scheduler = scheduler;
    }

    /** The initiator opens a request on an existing, active connection. */
    @PostMapping("/connections/{connectionId}/divorce")
    public ResponseEntity<Map<String, Object>> initiate(@PathVariable Long connectionId) {
        return ResponseEntity.ok(divorceService.initiate(currentUserId(), connectionId));
    }

    /** Pending state for this connection — what the chat UI renders on open. */
    @GetMapping("/connections/{connectionId}/divorce")
    public ResponseEntity<Map<String, Object>> state(@PathVariable Long connectionId) {
        return ResponseEntity.ok(divorceService.state(currentUserId(), connectionId));
    }

    /** Initiator only: withdraw it and leave the connection untouched. */
    @PutMapping("/divorce-requests/{id}/cancel")
    public ResponseEntity<Map<String, Object>> cancel(@PathVariable Long id) {
        return ResponseEntity.ok(divorceService.cancel(currentUserId(), id));
    }

    /** Respondent only: end the connection now. */
    @PutMapping("/divorce-requests/{id}/accept")
    public ResponseEntity<Map<String, Object>> accept(@PathVariable Long id) {
        return ResponseEntity.ok(divorceService.accept(currentUserId(), id));
    }

    /** Either party, and nobody else, may read the status. */
    @GetMapping("/divorce-requests/{id}")
    public ResponseEntity<Map<String, Object>> get(@PathVariable Long id) {
        return ResponseEntity.ok(divorceService.getRequest(currentUserId(), id));
    }

    /**
     * Runs the scheduled auto-acceptance pass immediately — the same method the
     * cron calls, not a parallel implementation — so the timeout behaviour can
     * be exercised and audited on demand rather than waiting up to an hour.
     */
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @PostMapping("/admin/divorce/auto-accept/run")
    public ResponseEntity<Map<String, Object>> runAutoAccept() {
        int dissolved = scheduler.sweepExpiredRequests();
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("dissolved", dissolved);
        out.put("ranAt", LocalDateTime.now().toString());
        return ResponseEntity.ok(out);
    }

    private Long currentUserId() {
        User me = CurrentUser.get();
        if (me == null) {
            throw new ApiException("Not authenticated", HttpStatus.UNAUTHORIZED);
        }
        return me.getId();
    }
}
