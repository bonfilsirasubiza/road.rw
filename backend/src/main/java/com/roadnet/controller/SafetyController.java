package com.roadnet.controller;

import com.roadnet.exception.ApiException;
import com.roadnet.model.Connection;
import com.roadnet.model.Report;
import com.roadnet.model.User;
import com.roadnet.model.UserBlock;
import com.roadnet.repository.ConnectionRepository;
import com.roadnet.repository.ReportRepository;
import com.roadnet.repository.UserBlockRepository;
import com.roadnet.repository.UserRepository;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.ConnectionService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/safety")
public class SafetyController {

    private final ReportRepository reportRepository;
    private final UserBlockRepository blockRepository;
    private final UserRepository userRepository;
    private final ConnectionRepository connectionRepository;
    private final ConnectionService connectionService;

    public SafetyController(ReportRepository reportRepository,
                            UserBlockRepository blockRepository,
                            UserRepository userRepository,
                            ConnectionRepository connectionRepository,
                            ConnectionService connectionService) {
        this.reportRepository = reportRepository;
        this.blockRepository = blockRepository;
        this.userRepository = userRepository;
        this.connectionRepository = connectionRepository;
        this.connectionService = connectionService;
    }

    @PostMapping("/report/user")
    public Map<String, Object> reportUser(@RequestBody Map<String, String> body) {
        User me = CurrentUser.get();
        Long userId = parsedId(body.get("userId"));
        String reason = body.get("reason");
        validateReport(reason);
        if (userId.equals(me.getId())) {
            throw new ApiException("You cannot report yourself", HttpStatus.BAD_REQUEST);
        }
        userRepository.findById(userId).orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
        if (reportRepository.existsByReporterIdAndTypeAndTargetId(me.getId(), Report.ReportType.USER, userId)) {
            throw new ApiException("You have already reported this user", HttpStatus.CONFLICT);
        }
        Report report = new Report(me.getId(), Report.ReportType.USER, userId, reason.trim());
        report.setDetails(body.get("details"));
        reportRepository.save(report);
        Map<String, Object> r = new HashMap<>();
        r.put("reported", true);
        r.put("message", "Thank you. Your report has been submitted for review.");
        return r;
    }

    @PostMapping("/report/moment")
    public Map<String, Object> reportMoment(@RequestBody Map<String, String> body) {
        User me = CurrentUser.get();
        Long momentId = parsedId(body.get("momentId"));
        String reason = body.get("reason");
        validateReport(reason);
        if (reportRepository.existsByReporterIdAndTypeAndTargetId(me.getId(), Report.ReportType.MOMENT, momentId)) {
            throw new ApiException("You have already reported this content", HttpStatus.CONFLICT);
        }
        Report report = new Report(me.getId(), Report.ReportType.MOMENT, momentId, reason.trim());
        report.setDetails(body.get("details"));
        reportRepository.save(report);
        Map<String, Object> r = new HashMap<>();
        r.put("reported", true);
        return r;
    }

    @PostMapping("/report/message")
    public Map<String, Object> reportMessage(@RequestBody Map<String, String> body) {
        User me = CurrentUser.get();
        Long messageId = parsedId(body.get("messageId"));
        String reason = body.get("reason");
        validateReport(reason);
        if (reportRepository.existsByReporterIdAndTypeAndTargetId(me.getId(), Report.ReportType.MESSAGE, messageId)) {
            throw new ApiException("You have already reported this message", HttpStatus.CONFLICT);
        }
        Report report = new Report(me.getId(), Report.ReportType.MESSAGE, messageId, reason.trim());
        report.setDetails(body.get("details"));
        reportRepository.save(report);
        Map<String, Object> r = new HashMap<>();
        r.put("reported", true);
        return r;
    }

    /**
     * The caller's own report history, newest first. Read-only and scoped by
     * reporter id; moderation notes and other members' reports stay hidden.
     */
    @GetMapping("/my-reports")
    public List<Map<String, Object>> myReports() {
        User me = CurrentUser.get();
        return reportRepository.findTop100ByReporterIdOrderByCreatedAtDesc(me.getId()).stream()
                .map(report -> {
                    Map<String, Object> row = new HashMap<>();
                    row.put("id", report.getId());
                    row.put("type", report.getType().name());
                    row.put("targetId", report.getTargetId());
                    row.put("reason", report.getReason());
                    row.put("status", report.getStatus().name());
                    row.put("createdAt", report.getCreatedAt());
                    row.put("resolvedAt", report.getResolvedAt());
                    return row;
                })
                .toList();
    }

    @PostMapping("/block")
    public Map<String, Object> block(@RequestBody Map<String, String> body) {
        User me = CurrentUser.get();
        Long userId = parsedId(body.get("userId"));
        if (userId.equals(me.getId())) {
            throw new ApiException("You cannot block yourself", HttpStatus.BAD_REQUEST);
        }
        userRepository.findById(userId).orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
        if (blockRepository.existsByBlockerIdAndBlockedId(me.getId(), userId)) {
            throw new ApiException("You have already blocked this user", HttpStatus.CONFLICT);
        }
        blockRepository.save(new UserBlock(me.getId(), userId));
        cleanupConnectionWith(me.getId(), userId);
        Map<String, Object> r = new HashMap<>();
        r.put("blocked", true);
        r.put("message", "The user has been blocked.");
        return r;
    }

    @DeleteMapping("/block/{userId}")
    public Map<String, Object> unblock(@PathVariable Long userId) {
        User me = CurrentUser.get();
        blockRepository.findByBlockerIdAndBlockedId(me.getId(), userId).ifPresent(blockRepository::delete);
        Map<String, Object> r = new HashMap<>();
        r.put("unblocked", true);
        return r;
    }

    @GetMapping("/blocked")
    public Map<String, Object> blockedUsers() {
        User me = CurrentUser.get();
        List<UserBlock> blocks = blockRepository.findByBlockerId(me.getId());
        List<Map<String, Object>> list = new ArrayList<>();
        for (UserBlock b : blocks) {
            userRepository.findById(b.getBlockedId()).ifPresent(u -> {
                Map<String, Object> m = new HashMap<>();
                m.put("id", u.getId());
                m.put("displayName", u.getDisplayName());
                m.put("profileImage", u.shouldHidePhotos() ? null : u.getProfileImage());
                m.put("username", u.getUsername());
                list.add(m);
            });
        }
        Map<String, Object> r = new HashMap<>();
        r.put("blockedUsers", list);
        return r;
    }

    @PostMapping("/unmatch")
    public Map<String, Object> unmatch(@RequestBody Map<String, String> body) {
        User me = CurrentUser.get();
        Connection connection;
        if (body.get("connectionId") != null && !body.get("connectionId").isBlank()) {
            long connectionId;
            try {
                connectionId = Long.parseLong(body.get("connectionId").trim());
            } catch (NumberFormatException e) {
                throw new ApiException("Invalid connectionId", HttpStatus.BAD_REQUEST);
            }
            connection = connectionRepository.findById(connectionId)
                    .orElseThrow(() -> new ApiException("Connection not found", HttpStatus.NOT_FOUND));
        } else {
            connection = connectionService.getActiveConnection(me.getId());
        }
        if (connection == null) {
            throw new ApiException("You do not have an active connection to unmatch", HttpStatus.BAD_REQUEST);
        }
        boolean participant = connection.getUserAId().equals(me.getId()) || connection.getUserBId().equals(me.getId());
        if (!participant) {
            throw new ApiException("You are not part of this connection", HttpStatus.FORBIDDEN);
        }
        connection.setActive(false);
        connectionRepository.save(connection);
        Map<String, Object> r = new HashMap<>();
        r.put("unmatched", true);
        r.put("message", "The connection has been ended.");
        return r;
    }

    private void cleanupConnectionWith(Long meId, Long otherId) {
        Connection connection = connectionService.getActiveConnectionBetween(meId, otherId);
        if (connection != null) {
            connection.setActive(false);
            connectionRepository.save(connection);
        }
    }

    private Long parsedId(String raw) {
        if (raw == null) {
            throw new ApiException("Missing target id", HttpStatus.BAD_REQUEST);
        }
        try {
            return Long.parseLong(raw);
        } catch (NumberFormatException e) {
            throw new ApiException("Invalid target id", HttpStatus.BAD_REQUEST);
        }
    }

    private void validateReport(String reason) {
        if (reason == null || reason.isBlank()) {
            throw new ApiException("A reason is required", HttpStatus.BAD_REQUEST);
        }
        if (reason.trim().length() > 200) {
            throw new ApiException("Reason is too long", HttpStatus.BAD_REQUEST);
        }
    }
}
