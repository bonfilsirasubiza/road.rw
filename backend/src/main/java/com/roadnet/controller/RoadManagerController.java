package com.roadnet.controller;

import com.roadnet.exception.ApiException;
import com.roadnet.model.ManagedProfileLink;
import com.roadnet.model.ManagementPermission;
import com.roadnet.model.User;
import com.roadnet.model.enums.ManagementPermissionType;
import com.roadnet.model.enums.OperationalStatus;
import com.roadnet.model.enums.PlatformFeature;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.PlanAccessService;
import com.roadnet.service.RoadManagerService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/road-manager")
public class RoadManagerController {

    private final RoadManagerService roadManagerService;
    private final PlanAccessService planAccessService;

    public RoadManagerController(RoadManagerService roadManagerService,
                                 PlanAccessService planAccessService) {
        this.roadManagerService = roadManagerService;
        this.planAccessService = planAccessService;
    }

    @PostMapping("/requests")
    public ResponseEntity<Map<String, Object>> createRequest(
            @RequestBody Map<String, Object> body) {
        User me = requireUser();
        Long ownerId = body.get("ownerId") == null
                ? null
                : Long.valueOf(body.get("ownerId").toString());
        List<ManagementPermissionType> permissions = PermissionParsing.parse(body.get("permissions"));
        ManagedProfileLink link = roadManagerService.requestToManage(requireManager(), ownerId, permissions);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(roadManagerService.summarize(link, me.getId()));
    }

    /** Requests where the caller is the profile owner (they decide). */
    @GetMapping("/requests/received")
    public List<Map<String, Object>> receivedRequests() {
        return roadManagerService.receivedRequests(requireUser().getId());
    }

    /** All relationships involving the caller (owner or manager lens). */
    @GetMapping("/authorizations")
    public List<Map<String, Object>> authorizations() {
        return roadManagerService.authorizations(requireUser().getId());
    }

    /** Deterministic dashboard payload for the Road Manager landing page. */
    @GetMapping("/overview")
    public Map<String, Object> overview() {
        return roadManagerService.overview(requireUser());
    }

    /** Manager dashboard: every profile the caller manages (or requested). */
    @GetMapping("/managed")
    public List<Map<String, Object>> myManagedProfiles() {
        return roadManagerService.myManagedProfiles(requireUser().getId());
    }

    /** Owner dashboard: every authorization over the caller's own profile. */
    @GetMapping("/owners")
    public List<Map<String, Object>> ownerManagedProfiles() {
        return roadManagerService.ownerManagedProfiles(requireUser().getId());
    }

    /** Consolidated audit trail for every relationship involving the caller. */
    @GetMapping("/activity")
    public List<Map<String, Object>> activity() {
        return roadManagerService.activityForUser(requireUser().getId());
    }

    /** Audit trail for one authorization (owner or manager of that link only). */
    @GetMapping("/authorizations/{id}/activity")
    public List<Map<String, Object>> activityForLink(@PathVariable Long id) {
        return roadManagerService.activityForLink(id, requireUser());
    }

    /** VIEW-gated owner profile read, exercised by an authorized manager. */
    @GetMapping("/profiles/{ownerId}")
    public Map<String, Object> viewProfile(@PathVariable Long ownerId) {
        return roadManagerService.viewProfile(requireUser(), ownerId);
    }

    /** Search adult users the caller could ask to manage. */
    @GetMapping("/owners/search")
    public List<Map<String, Object>> searchOwners(@RequestParam String q) {
        return roadManagerService.searchOwners(requireUser(), q);
    }

    /* ---- Post-approval management actions (permission-gated, audited) ---- */

    /** MANAGE_PROFILE: manager edits permitted owner-profile fields. */
    @PutMapping("/profiles/{ownerId}")
    public Map<String, Object> updateProfile(@PathVariable Long ownerId,
                                             @RequestBody Map<String, Object> body) {
        return roadManagerService.updateManagedProfile(requireManager(), ownerId, body);
    }

    /** STATUS: manager sets the operational status of the managed profile. */
    @PutMapping("/profiles/{ownerId}/status")
    public Map<String, Object> updateStatus(@PathVariable Long ownerId,
                                            @RequestBody Map<String, Object> body) {
        Object raw = body.get("status");
        if (raw == null) {
            throw new ApiException("status is required", HttpStatus.BAD_REQUEST);
        }
        OperationalStatus status;
        try {
            status = OperationalStatus.valueOf(String.valueOf(raw).trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new ApiException("Unknown operational status", HttpStatus.BAD_REQUEST);
        }
        return roadManagerService.setOperationalStatus(requireManager(), ownerId, status);
    }

    /** Appointment book for one authorization (owner or manager only). */
    @GetMapping("/authorizations/{id}/appointments")
    public List<Map<String, Object>> appointments(@PathVariable Long id) {
        return roadManagerService.listAppointments(requireUser(), id);
    }

    /** SCHEDULE_APPOINTMENTS: manager books an appointment on the profile. */
    @PostMapping("/profiles/{ownerId}/appointments")
    public ResponseEntity<Map<String, Object>> createAppointment(
            @PathVariable Long ownerId, @RequestBody Map<String, Object> body) {
        Map<String, Object> created =
                roadManagerService.createAppointment(requireManager(), ownerId, body);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    /** Owner or manager (SCHEDULE_APPOINTMENTS) moves an appointment. */
    @PutMapping("/appointments/{id}/reschedule")
    public Map<String, Object> rescheduleAppointment(
            @PathVariable Long id, @RequestBody Map<String, Object> body) {
        LocalDateTime at = null;
        if (body.get("scheduledAt") != null) {
            at = LocalDateTime.parse(String.valueOf(body.get("scheduledAt")).trim());
        }
        Integer duration = body.get("durationMinutes") == null ? null
                : Integer.valueOf(String.valueOf(body.get("durationMinutes")).trim());
        return roadManagerService.rescheduleAppointment(requireManager(), id, at, duration);
    }

    /** Owner or manager (SCHEDULE_APPOINTMENTS) cancels an appointment. */
    @PutMapping("/appointments/{id}/cancel")
    public Map<String, Object> cancelAppointment(
            @PathVariable Long id, @RequestBody(required = false) Map<String, Object> body) {
        String reason = body == null ? null : String.valueOf(body.get("reason"));
        return roadManagerService.cancelAppointment(requireManager(), id, reason);
    }

    /** Owner or manager confirms a planned appointment. */
    @PutMapping("/appointments/{id}/confirm")
    public Map<String, Object> confirmAppointment(@PathVariable Long id) {
        return roadManagerService.confirmAppointment(requireManager(), id);
    }

    /** COMMUNICATE: manager posts an announcement/update to the owner. */
    @PostMapping("/profiles/{ownerId}/announce")
    public Map<String, Object> announce(@PathVariable Long ownerId,
                                        @RequestBody Map<String, Object> body) {
        return roadManagerService.announce(requireManager(), ownerId,
                body.get("message") == null ? null : String.valueOf(body.get("message")));
    }

    @PutMapping("/requests/{id}/respond")
    public ResponseEntity<Map<String, Object>> respond(
            @PathVariable Long id, @RequestBody Map<String, Object> body) {
        User me = requireUser();
        boolean allow = body.get("allow") != null && Boolean.parseBoolean(body.get("allow").toString());
        ManagedProfileLink link = roadManagerService.respond(id, me, allow);
        return ResponseEntity.ok(roadManagerService.summarize(link, me.getId()));
    }

    /** The requesting manager withdraws their own pending request. */
    @PutMapping("/requests/{id}/withdraw")
    public ResponseEntity<Map<String, Object>> withdraw(
            @PathVariable Long id) {
        User me = requireUser();
        ManagedProfileLink link = roadManagerService.withdrawRequest(id, me);
        return ResponseEntity.ok(roadManagerService.summarize(link, me.getId()));
    }

    /** Owner accepts/declines several incoming requests; per-item results. */
    @PostMapping("/bulk/respond")
    public List<Map<String, Object>> bulkRespond(@RequestBody Map<String, Object> body) {
        User me = requireUser();
        return roadManagerService.bulkRespond(me,
                ids(body.get("ids")),
                body.get("allow") != null && Boolean.parseBoolean(body.get("allow").toString()));
    }

    /** Owner revokes several authorizations; per-item results. */
    @PostMapping("/bulk/revoke")
    public List<Map<String, Object>> bulkRevoke(@RequestBody Map<String, Object> body) {
        User me = requireUser();
        return roadManagerService.bulkRevoke(me, ids(body.get("ids")));
    }

    /** Manager updates status across profiles they manage; per-item results. */
    @PutMapping("/bulk/status")
    public List<Map<String, Object>> bulkStatus(@RequestBody Map<String, Object> body) {
        User me = requireUser();
        Object raw = body.get("status");
        OperationalStatus status;
        try {
            status = raw == null || String.valueOf(raw).isBlank()
                    ? null : OperationalStatus.valueOf(String.valueOf(raw).trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new ApiException("Unknown operational status", HttpStatus.BAD_REQUEST);
        }
        return roadManagerService.bulkStatus(me, ids(body.get("ids")), status);
    }

    @PutMapping("/authorizations/{id}/permissions")
    public List<Map<String, Object>> updatePermissions(
            @PathVariable Long id, @RequestBody Map<String, Object> body) {
        User me = requireUser();
        List<ManagementPermissionType> permissions = PermissionParsing.parse(body.get("permissions"));
        List<ManagementPermission> updated = roadManagerService.updatePermissions(id, me, permissions);
        return updated.stream().map(p -> {
            Map<String, Object> m = new HashMap<>();
            m.put("permissionType", p.getPermissionType().name());
            m.put("grantedAt", p.getGrantedAt());
            return m;
        }).toList();
    }

    @DeleteMapping("/authorizations/{id}")
    public ResponseEntity<Map<String, Object>> revoke(@PathVariable Long id) {
        User me = requireUser();
        ManagedProfileLink link = roadManagerService.revoke(id, me);
        return ResponseEntity.ok(roadManagerService.summarize(link, me.getId()));
    }

    @DeleteMapping("/authorizations/{id}/with-reason")
    public ResponseEntity<Map<String, Object>> revokeWithReason(
            @PathVariable Long id, @RequestBody Map<String, Object> body) {
        User me = requireUser();
        String reason = body.get("reason") == null ? null : String.valueOf(body.get("reason"));
        ManagedProfileLink link = roadManagerService.revokeWithReason(id, me, reason);
        return ResponseEntity.ok(roadManagerService.summarize(link, me.getId()));
    }

    @GetMapping("/eligibility")
    public Map<String, Object> checkEligibility() {
        return roadManagerService.checkEligibility(requireUser());
    }

    @PostMapping("/persons")
    public ResponseEntity<Map<String, Object>> addPersonToManage(
            @RequestBody Map<String, Object> body) {
        Map<String, Object> result = roadManagerService.addPersonToManage(requireManager(), body);
        return ResponseEntity.status(HttpStatus.CREATED).body(result);
    }

    @GetMapping("/chat-suggestions")
    public List<Map<String, Object>> chatSuggestions(
            @RequestParam(defaultValue = "false") boolean unreadOnly) {
        return roadManagerService.chatSuggestions(requireUser(), unreadOnly);
    }

    @PostMapping("/chat-suggestions/{id}/read")
    public Map<String, Object> markChatSuggestionRead(@PathVariable Long id) {
        return roadManagerService.markChatSuggestionRead(requireUser(), id);
    }

    private User requireUser() {
        User me = CurrentUser.get();
        if (me == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        return me;
    }

    /**
     * The caller plus the Platinum gate.
     *
     * <p>Applied to every mutating Road Manager route. Checked here rather than
     * inside each service method because the gate is about <em>the account</em>,
     * not about the link being operated on — a revoked link and a downgraded plan
     * are different refusals and must not be conflated.
     */
    private User requireManager() {
        User me = requireUser();
        planAccessService.require(me, PlatformFeature.ROAD_MANAGER);
        return me;
    }

    private static List<Long> ids(Object raw) {
        if (!(raw instanceof java.util.List<?> list) || list.isEmpty()) {
            return List.of();
        }
        List<Long> out = new ArrayList<>();
        for (Object o : list) {
            try {
                out.add(Long.valueOf(String.valueOf(o).trim()));
            } catch (NumberFormatException ex) {
                throw new ApiException("ids must contain numeric link ids",
                        HttpStatus.BAD_REQUEST);
            }
        }
        return out;
    }

    static final class PermissionParsing {
        static List<ManagementPermissionType> parse(Object raw) {
            if (!(raw instanceof java.util.List<?> list) || list.isEmpty()) {
                return List.of(ManagementPermissionType.VIEW);
            }
            List<ManagementPermissionType> out = new ArrayList<>();
            for (Object o : list) {
                try {
                    out.add(ManagementPermissionType.valueOf(String.valueOf(o).trim()));
                } catch (IllegalArgumentException ex) {
                    throw new ApiException("Unknown permission type: " + o,
                            HttpStatus.BAD_REQUEST);
                }
            }
            return out;
        }
    }
}