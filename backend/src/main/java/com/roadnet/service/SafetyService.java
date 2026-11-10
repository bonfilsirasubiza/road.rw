package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.ModerationAction;
import com.roadnet.model.Report;
import com.roadnet.model.SafetyAction;
import com.roadnet.model.SafetyContentPage;
import com.roadnet.model.User;
import com.roadnet.model.enums.ModerationActionType;
import com.roadnet.model.enums.ReportStatus;
import com.roadnet.model.enums.SafetyActionType;
import com.roadnet.model.enums.UserStatus;
import com.roadnet.repository.ModerationActionRepository;
import com.roadnet.repository.ReportRepository;
import com.roadnet.repository.SafetyActionRepository;
import com.roadnet.repository.SafetyContentPageRepository;
import com.roadnet.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
public class SafetyService {

    private final ReportRepository reportRepository;
    private final SafetyActionRepository safetyActionRepository;
    private final SafetyContentPageRepository contentPageRepository;
    private final ModerationActionRepository moderationActionRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;

    public SafetyService(ReportRepository reportRepository,
                         SafetyActionRepository safetyActionRepository,
                         SafetyContentPageRepository contentPageRepository,
                         ModerationActionRepository moderationActionRepository,
                         UserRepository userRepository,
                         AuditService auditService) {
        this.reportRepository = reportRepository;
        this.safetyActionRepository = safetyActionRepository;
        this.contentPageRepository = contentPageRepository;
        this.moderationActionRepository = moderationActionRepository;
        this.userRepository = userRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> listReports(String severity, String type, String status, String age,
                                           int page, int size) {
        ReportStatus statusFilter = parseStatus(status);
        List<Report> all = reportRepository.findTop100ByOrderByCreatedAtDesc();

        List<Report> filtered = all.stream()
                .filter(r -> type == null || type.isBlank() || r.getType().name().equalsIgnoreCase(type))
                // null statusFilter means "no filter", so the comparison must be
                // skipped entirely rather than compared against null.
                .filter(r -> statusFilter == null || r.getStatus() == statusFilter)
                .filter(r -> {
                    if (age == null || age.isBlank()) return true;
                    try {
                        int days = Integer.parseInt(age);
                        return r.getCreatedAt() != null && r.getCreatedAt().isAfter(LocalDateTime.now().minusDays(days));
                    } catch (NumberFormatException e) { return true; }
                })
                .toList();

        int total = filtered.size();
        int pageSize = Math.min(Math.max(size, 1), 100);
        int from = Math.max(0, Math.min(total, page * pageSize));
        int to = Math.min(total, from + pageSize);
        List<Report> pageContent = filtered.subList(from, to);

        return Map.of(
                "content", pageContent,
                "totalElements", (long) total,
                "totalPages", size <= 0 ? 1 : (int) Math.ceil((double) total / size),
                "page", page,
                "size", pageSize
        );
    }

    /**
     * Parses the admin queue's {@code status} filter.
     *
     * <p>Absent or blank means "no status filter" and is represented as
     * {@code null}, which the stream predicate treats as always-true.
     *
     * <p>An unrecognised value is a 400 rather than a silently ignored
     * parameter: this filter is reachable from the admin UI, and returning the
     * whole queue for a typo would show an operator a backlog they did not ask
     * for while believing it was filtered.
     */
    private ReportStatus parseStatus(String status) {
        if (status == null || status.isBlank()) {
            return null;
        }
        try {
            return ReportStatus.valueOf(status.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new ApiException("Invalid report status: " + status, HttpStatus.BAD_REQUEST);
        }
    }

    @Transactional(readOnly = true)
    public Report getReport(Long id) {
        return reportRepository.findById(id)
                .orElseThrow(() -> new ApiException("Report not found", HttpStatus.NOT_FOUND));
    }

    @Transactional(readOnly = true)
    public List<SafetyAction> getReportActions(Long reportId) {
        return safetyActionRepository.findByReportIdOrderByCreatedAtDesc(reportId);
    }

    @Transactional
    public Map<String, String> actOnReport(Long adminUserId, Long reportId, String actionType,
                                           String notes, String ip) {
        Report report = reportRepository.findById(reportId)
                .orElseThrow(() -> new ApiException("Report not found", HttpStatus.NOT_FOUND));

        SafetyActionType type;
        try {
            if (actionType == null || actionType.isBlank()) {
                throw new ApiException("actionType is required", HttpStatus.BAD_REQUEST);
            }
            type = SafetyActionType.valueOf(actionType.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new ApiException("Invalid action type: " + actionType, HttpStatus.BAD_REQUEST);
        }

        SafetyAction action = new SafetyAction();
        action.setReportId(reportId);
        action.setActionType(type);
        action.setAdminUserId(adminUserId);
        action.setNotes(notes);
        safetyActionRepository.save(action);

        if (type == SafetyActionType.WARN || type == SafetyActionType.SUSPEND || type == SafetyActionType.BAN) {
            User reported = userRepository.findById(report.getTargetId()).orElse(null);
            if (reported != null) {
                ModerationAction ma = new ModerationAction();
                ma.setUserId(reported.getId());
                ma.setAdminUserId(adminUserId);
                ma.setActionType(type == SafetyActionType.WARN ? ModerationActionType.WARN :
                        type == SafetyActionType.SUSPEND ? ModerationActionType.SUSPEND :
                                ModerationActionType.BAN);
                ma.setReason("Safety report #" + reportId + ": " + (notes != null ? notes : ""));
                moderationActionRepository.save(ma);

                if (type == SafetyActionType.SUSPEND) {
                    reported.setStatus(UserStatus.SUSPENDED);
                    reported.revokeSessions();
                } else if (type == SafetyActionType.BAN) {
                    reported.setStatus(UserStatus.BANNED);
                    reported.revokeSessions();
                }
                userRepository.save(reported);
            }
        }

        auditService.record(adminUserId, "SAFETY_ACTION_" + type.name(), "REPORT",
                String.valueOf(reportId), null,
                Map.of("action", type.name(), "notes", notes != null ? notes : ""), ip);

        // A recorded action means a human has dealt with this report, so it
        // leaves the open backlog and starts counting toward the public
        // throughput figure. DISMISS and ESCALATE count too: dismissing a
        // report is a decision, not an absence of one. markResolved keeps the
        // original resolvedAt, so a second action on the same report cannot
        // re-date it into the 7-day window.
        if (report.markResolved(LocalDateTime.now())) {
            reportRepository.save(report);
        }

        return Map.of("action", type.name());
    }

    @Transactional(readOnly = true)
    public List<Report> getIncidentsForUser(Long userId) {
        return reportRepository.findTop100ByOrderByCreatedAtDesc().stream()
                .filter(r -> r.getType() == Report.ReportType.USER && r.getTargetId().equals(userId))
                .toList();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getSafetyStats() {
        long reportsToday = reportRepository.findTop100ByOrderByCreatedAtDesc().stream()
                .filter(r -> r.getCreatedAt() != null
                        && r.getCreatedAt().isAfter(LocalDateTime.now().toLocalDate().atStartOfDay()))
                .count();
        // Counted, not aliased to reportsToday: "filed today" and "still
        // unanswered" are different numbers, and an operator reading a backlog
        // was previously shown today's filing spike instead.
        long openReports = reportRepository.countByStatusNot(ReportStatus.RESOLVED);
        long suspended = userRepository.findAll().stream().filter(u -> u.getStatus() == UserStatus.SUSPENDED).count();
        long banned = userRepository.findAll().stream().filter(u -> u.getStatus() == UserStatus.BANNED).count();
        return Map.of("reportsToday", reportsToday, "openReports", openReports,
                "suspendedUsers", suspended, "bannedUsers", banned);
    }

    @Transactional(readOnly = true)
    public SafetyContentPage getContentPage(String slug) {
        return contentPageRepository.findBySlug(slug).orElse(null);
    }

    @Transactional
    public SafetyContentPage saveContentPage(SafetyContentPage page, Long adminUserId, String ip) {
        SafetyContentPage existing = contentPageRepository.findBySlug(page.getSlug()).orElse(null);
        if (existing != null) {
            existing.setTitle(page.getTitle());
            existing.setBody(page.getBody());
            page = contentPageRepository.save(existing);
        } else {
            page = contentPageRepository.save(page);
        }
        auditService.record(adminUserId, "UPDATE_SAFETY_CONTENT", "SAFETY_CONTENT_PAGE",
                page.getSlug(), null, Map.of("title", page.getTitle()), ip);
        return page;
    }
}
