package com.roadnet.controller;

import com.roadnet.dto.AdminActivityLogItem;
import com.roadnet.dto.AdminUserDetail;
import com.roadnet.dto.AdminUserListItem;
import com.roadnet.dto.BulkActionRequest;
import com.roadnet.dto.ModerateUserRequest;
import com.roadnet.dto.NoteRequest;
import com.roadnet.dto.PagedResponse;
import com.roadnet.dto.VerifyUserRequest;
import com.roadnet.model.AdminNote;
import com.roadnet.model.AuditLog;
import com.roadnet.model.User;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.AdminUserService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/**
 * User administration. The class-level rule admits every admin role including
 * the read-only one, which is correct for the read endpoints below.
 *
 * <p>Anything that CHANGES a member's account is narrowed further on the method
 * itself. The class rule previously also governed {@code /bulk-action}, whose
 * SUSPEND branch writes {@code UserStatus.SUSPENDED} — which meant an
 * ANALYST_READONLY, whose entire purpose is read access, could lock any member
 * out of the product.
 */
@RestController
@RequestMapping("/api/admin/users")
@PreAuthorize("hasAnyRole('SUPER_ADMIN','TRUST_SAFETY_MODERATOR','CONTENT_MODERATOR','SUPPORT_AGENT','ANALYST_READONLY')")
public class AdminUserController {

    private final AdminUserService userService;

    public AdminUserController(AdminUserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<PagedResponse<AdminUserListItem>> list(
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String country,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime signupFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime signupTo,
            @RequestParam(required = false) String tier,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String sort) {
        return ResponseEntity.ok(userService.listUsers(type, status, country, signupFrom, signupTo,
                tier, search, page, size, sort));
    }

    @GetMapping("/countries")
    public ResponseEntity<List<String>> countries() {
        return ResponseEntity.ok(userService.distinctCountries());
    }

    /**
     * Suspend / ban / reinstate a batch of members.
     *
     * <p>Excludes ANALYST_READONLY explicitly. Method-level rules do not widen
     * the class-level one, so this can only ever be narrower.
     */
@PostMapping("/bulk-action")
@PreAuthorize("hasAnyRole('SUPER_ADMIN','TRUST_SAFETY_MODERATOR')")
public ResponseEntity<Map<String, Object>> bulkAction(@Valid @RequestBody BulkActionRequest request,
                                                      HttpServletRequest http) {
        Long adminId = currentAdminId();
        return ResponseEntity.ok(userService.bulkAction(adminId, request.getUserIds(),
                request.getAction(), http.getRemoteAddr()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<AdminUserDetail> detail(@PathVariable Long id) {
        return ResponseEntity.ok(userService.getUserDetail(id));
    }

    @GetMapping("/{id}/activity-log")
    public ResponseEntity<PagedResponse<AdminActivityLogItem>> activityLog(
            @PathVariable Long id,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(userService.getActivityLog(id, page, size));
    }

    @GetMapping("/{id}/subscription-history")
    public ResponseEntity<PagedResponse<Map<String, Object>>> subscriptionHistory(
            @PathVariable Long id,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(userService.getSubscriptionHistory(id, page, size));
    }

    @GetMapping("/{id}/connections")
    public ResponseEntity<PagedResponse<Map<String, Object>>> connections(
            @PathVariable Long id,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(userService.getConnections(id, page, size));
    }

    @GetMapping("/{id}/audit-trail")
    public ResponseEntity<PagedResponse<AuditLog>> auditTrail(
            @PathVariable Long id,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(userService.getAuditTrail(id, page, size));
    }

    /**
     * Approve or reject a member's verification for a channel (EMAIL/PHONE/ID).
     * Writes a moderation action and an audit row, and grants the matching
     * reward when a phone/identity verification is approved.
     */
    @PostMapping("/{id}/verify")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','TRUST_SAFETY_MODERATOR')")
    public ResponseEntity<Map<String, Object>> verify(@PathVariable Long id,
                                                      @Valid @RequestBody VerifyUserRequest request,
                                                      HttpServletRequest http) {
        boolean approve = !Boolean.FALSE.equals(request.getApprove());
        userService.verify(currentAdminId(), id, request.getChannel(), approve, http.getRemoteAddr());
        return ResponseEntity.ok(Map.of("userId", id, "channel", request.getChannel(), "approved", approve));
    }

    /**
     * Warn / suspend / ban / reinstate / delete a member. Narrowed to the roles
     * whose job is account enforcement.
     */
    @PostMapping("/{id}/moderate")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','TRUST_SAFETY_MODERATOR')")
    public ResponseEntity<Map<String, String>> moderate(@PathVariable Long id,
                                                        @Valid @RequestBody ModerateUserRequest request,
                                                        HttpServletRequest http) {
        return ResponseEntity.ok(userService.moderate(currentAdminId(), id, request.getActionType(),
                request.getReason(), request.getDurationDays(), http.getRemoteAddr()));
    }

    /** Add an internal note to a member's file. */
    @PostMapping("/{id}/notes")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','TRUST_SAFETY_MODERATOR','CONTENT_MODERATOR','SUPPORT_AGENT')")
    public ResponseEntity<Map<String, Object>> addNote(@PathVariable Long id,
                                                       @Valid @RequestBody NoteRequest request,
                                                       HttpServletRequest http) {
        AdminNote note = userService.addNote(currentAdminId(), id, request.getNote(), http.getRemoteAddr());
        Map<String, Object> body = new java.util.LinkedHashMap<>();
        body.put("id", note.getId());
        body.put("userId", id);
        body.put("note", note.getNote());
        body.put("createdAt", note.getCreatedAt() == null ? null : note.getCreatedAt().toString());
        return ResponseEntity.ok(body);
    }

    /** The notes on a member's file, newest first. */
    @GetMapping("/{id}/notes")
    public ResponseEntity<List<AdminNote>> notes(@PathVariable Long id) {
        return ResponseEntity.ok(userService.getNotes(id));
    }

    private Long currentAdminId() {
        User admin = CurrentUser.get();
        if (admin == null) {
            throw new com.roadnet.exception.ApiException("Not authenticated", org.springframework.http.HttpStatus.UNAUTHORIZED);
        }
        return admin.getId();
    }
}