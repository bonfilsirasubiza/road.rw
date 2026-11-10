package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.Report;
import com.roadnet.model.SafetyAction;
import com.roadnet.model.User;
import com.roadnet.model.enums.ReportStatus;
import com.roadnet.model.enums.SafetyActionType;
import com.roadnet.model.enums.UserStatus;
import com.roadnet.repository.ModerationActionRepository;
import com.roadnet.repository.ReportRepository;
import com.roadnet.repository.SafetyActionRepository;
import com.roadnet.repository.SafetyContentPageRepository;
import com.roadnet.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Report moderation lifecycle: acting on a report must close it out, and the
 * admin queue's {@code status} filter must actually filter.
 */
class SafetyServiceTest {

    private final ReportRepository reportRepository = mock(ReportRepository.class);
    private final SafetyActionRepository safetyActionRepository = mock(SafetyActionRepository.class);
    private final SafetyContentPageRepository contentPageRepository = mock(SafetyContentPageRepository.class);
    private final ModerationActionRepository moderationActionRepository = mock(ModerationActionRepository.class);
    private final UserRepository userRepository = mock(UserRepository.class);
    private final AuditService auditService = mock(AuditService.class);

    private SafetyService service() {
        return new SafetyService(reportRepository, safetyActionRepository, contentPageRepository,
                moderationActionRepository, userRepository, auditService);
    }

    @BeforeEach
    void stubAbsentReportedUser() {
        when(userRepository.findById(any())).thenReturn(Optional.empty());
    }

    private static Report report(long id) {
        Report report = new Report();
        report.setId(id);
        return report;
    }

    private static Report resolvedReport(long id) {
        Report report = report(id);
        report.setStatus(ReportStatus.RESOLVED);
        report.setResolvedAt(LocalDateTime.now());
        return report;
    }

    private Report givenReport(long id) {
        Report report = report(id);
        when(reportRepository.findById(id)).thenReturn(Optional.of(report));
        return report;
    }

    @Test
    void aFreshReportStartsOpen() {
        Report fresh = report(1L);

        assertThat(fresh.getStatus()).isEqualTo(ReportStatus.NEW);
        assertThat(fresh.getResolvedAt()).isNull();
    }

    @Test
    void dismissingAReportResolvesIt() {
        Report report = givenReport(7L);

        service().actOnReport(99L, 7L, "DISMISS", "not a violation", "1.1.1.1");

        assertThat(report.getStatus()).isEqualTo(ReportStatus.RESOLVED);
        assertThat(report.getResolvedAt()).isNotNull();
        verify(reportRepository).save(report);
    }

    @Test
    void everyActionTypeResolvesTheReport() {
        for (SafetyActionType type : List.of(SafetyActionType.WARN, SafetyActionType.SUSPEND,
                SafetyActionType.BAN, SafetyActionType.DISMISS, SafetyActionType.ESCALATE)) {
            SafetyServiceTestCase tc = new SafetyServiceTestCase();
            Report report = tc.act(type);

            assertThat(report.getStatus()).isEqualTo(ReportStatus.RESOLVED);
            assertThat(report.getResolvedAt()).isNotNull();
        }
    }

    /** Isolated collaborators per iteration so state cannot leak between action types. */
    private final class SafetyServiceTestCase {
        private final ReportRepository reports = mock(ReportRepository.class);
        private final SafetyActionRepository actions = mock(SafetyActionRepository.class);

        Report act(SafetyActionType type) {
            Report report = report(type.ordinal() + 1L);
            when(reports.findById(report.getId())).thenReturn(Optional.of(report));
            when(userRepository.findById(any())).thenReturn(Optional.empty());

            new SafetyService(reports, actions, contentPageRepository, moderationActionRepository,
                    userRepository, auditService)
                    .actOnReport(99L, report.getId(), type.name(), "note", "1.1.1.1");

            return report;
        }
    }

    @Test
    void aSecondActionDoesNotReDateTheResolution() {
        Report report = givenReport(10L);

        service().actOnReport(99L, 10L, "WARN", "first", "1.1.1.1");
        LocalDateTime firstResolvedAt = report.getResolvedAt();

        service().actOnReport(99L, 10L, "BAN", "second", "1.1.1.1");

        // Re-acting must not slide the report forward in time and let it inflate
        // the public "resolved in the last 7 days" counter a second time.
        assertThat(report.getStatus()).isEqualTo(ReportStatus.RESOLVED);
        assertThat(report.getResolvedAt()).isEqualTo(firstResolvedAt);
    }

    @Test
    void actingOnAMissingReportIsANotFound() {
        when(reportRepository.findById(404L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service().actOnReport(99L, 404L, "DISMISS", null, "1.1.1.1"))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("Report not found");
    }

    @Test
    void anUnknownActionTypeIsRejectedAndLeavesTheReportOpen() {
        Report report = givenReport(11L);

        assertThatThrownBy(() -> service().actOnReport(99L, 11L, "NUCLEAR", null, "1.1.1.1"))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("Invalid action type");

        assertThat(report.getStatus()).isEqualTo(ReportStatus.NEW);
        assertThat(report.getResolvedAt()).isNull();
        verify(safetyActionRepository, never()).save(any(SafetyAction.class));
        verify(reportRepository, never()).save(any(Report.class));
    }

    @Test
    void theActionIsRecordedAlongsideTheResolution() {
        Report report = givenReport(12L);

        service().actOnReport(99L, 12L, "SUSPEND", "abuse", "1.1.1.1");

        // Both writes happen, so a report is never marked resolved with no
        // recorded action explaining why.
        verify(safetyActionRepository).save(any(SafetyAction.class));
        verify(reportRepository).save(report);
    }

    @Test
    void statusFilterKeepsOnlyMatchingReports() {
        when(reportRepository.findTop100ByOrderByCreatedAtDesc())
                .thenReturn(List.of(report(1L), resolvedReport(2L)));

        Map<String, Object> page = service().listReports(null, null, "RESOLVED", null, 0, 10);

        assertThat(page.get("totalElements")).isEqualTo(1L);
        assertThat(contentOf(page)).extracting(Report::getId).containsExactly(2L);
    }

    @Test
    void statusFilterIsCaseInsensitive() {
        when(reportRepository.findTop100ByOrderByCreatedAtDesc())
                .thenReturn(List.of(report(1L), resolvedReport(2L)));

        assertThat(service().listReports(null, null, "resolved", null, 0, 10).get("totalElements"))
                .isEqualTo(1L);
    }

    @Test
    void blankOrAbsentStatusFilterMeansNoFiltering() {
        when(reportRepository.findTop100ByOrderByCreatedAtDesc())
                .thenReturn(List.of(report(1L), resolvedReport(2L)));

        assertThat(service().listReports(null, null, "", null, 0, 10).get("totalElements")).isEqualTo(2L);
        assertThat(service().listReports(null, null, null, null, 0, 10).get("totalElements")).isEqualTo(2L);
    }

    @Test
    void anUnknownStatusFilterIsRejected() {
        when(reportRepository.findTop100ByOrderByCreatedAtDesc()).thenReturn(List.of(report(1L)));

        // Silently ignoring a typo would show an operator a queue they did not
        // ask for while appearing to be filtered.
        assertThatThrownBy(() -> service().listReports(null, null, "PENDING", null, 0, 10))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("Invalid report status");
    }

    @Test
    void openReportsCountsTheBacklogRatherThanTodaysFilings() {
        User suspended = new User();
        suspended.setStatus(UserStatus.SUSPENDED);
        User active = new User();
        active.setStatus(UserStatus.ACTIVE);
        when(userRepository.findAll()).thenReturn(List.of(suspended, active));
        when(reportRepository.findTop100ByOrderByCreatedAtDesc()).thenReturn(List.of(report(1L)));
        when(reportRepository.countByStatusNot(ReportStatus.RESOLVED)).thenReturn(5L);

        Map<String, Object> stats = service().getSafetyStats();

        assertThat(stats.get("reportsToday")).isEqualTo(0L);
        assertThat(stats.get("openReports")).isEqualTo(5L);
        assertThat(stats.get("suspendedUsers")).isEqualTo(1L);
        assertThat(stats.get("bannedUsers")).isEqualTo(0L);
    }

    @SuppressWarnings("unchecked")
    private static List<Report> contentOf(Map<String, Object> page) {
        return (List<Report>) page.get("content");
    }
}