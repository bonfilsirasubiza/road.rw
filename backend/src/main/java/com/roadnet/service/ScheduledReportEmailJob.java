package com.roadnet.service;

import com.roadnet.model.ScheduledReport;
import com.roadnet.repository.ScheduledReportRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.Map;

/**
 * Emails scheduled analytics reports (DAILY/WEEKLY/MONTHLY) to the configured
 * recipients whenever their period has elapsed. No-op unless real mail
 * delivery is enabled ({@code MAIL_ENABLED=true}).
 */
@Component
public class ScheduledReportEmailJob {

    private static final Logger log = LoggerFactory.getLogger(ScheduledReportEmailJob.class);

    private final ScheduledReportRepository scheduledReportRepository;
    private final AnalyticsService analyticsService;
    private final MailService mailService;

    public ScheduledReportEmailJob(ScheduledReportRepository scheduledReportRepository,
                                   AnalyticsService analyticsService,
                                   MailService mailService) {
        this.scheduledReportRepository = scheduledReportRepository;
        this.analyticsService = analyticsService;
        this.mailService = mailService;
    }

    @Scheduled(fixedDelayString = "${roadnet.report.email-check-ms:300000}")
    public void dispatchDueReports() {
        if (!mailService.isEnabled()) {
            return;
        }
        List<ScheduledReport> due = scheduledReportRepository.findAll().stream()
                .filter(this::isDue)
                .toList();
        if (due.isEmpty()) {
            return;
        }
        due.forEach(this::dispatch);
    }

    private boolean isDue(ScheduledReport report) {
        Duration period = periodOf(report.getFrequency());
        return report.getLastSentAt() == null
                || report.getLastSentAt().plus(period).isBefore(LocalDateTime.now());
    }

    private Duration periodOf(ScheduledReport.Frequency frequency) {
        if (frequency == null) {
            return Duration.ofDays(7);
        }
        return switch (frequency) {
            case DAILY -> Duration.ofDays(1);
            case MONTHLY -> Duration.ofDays(30);
            case WEEKLY -> Duration.ofDays(7);
        };
    }

    private void dispatch(ScheduledReport report) {
        try {
            String reportName = prettyName(report.getReportType());
            Map<String, Object> data = generate(report.getReportType());
            List<String> recipients = recipientsOf(report.getRecipientEmails());
            if (recipients.isEmpty()) {
                log.warn("[REPORT] scheduled report {} has no recipients; skipping", report.getId());
                return;
            }
            String html = renderHtml(reportName, data);
            for (String to : recipients) {
                mailService.sendNotification(to, reportName + " — ROAD.rw analytics",
                        "Your scheduled " + reportName.toLowerCase() + " report is ready.", html);
            }
            report.setLastSentAt(LocalDateTime.now());
            scheduledReportRepository.save(report);
            log.info("[REPORT] emailed {} recipient(s) for scheduled report {} ({})",
                    recipients.size(), report.getId(), report.getReportType());
        } catch (RuntimeException ex) {
            log.warn("[REPORT] failed to dispatch scheduled report {}: {}", report.getId(), ex.getMessage());
        }
    }

    private List<String> recipientsOf(String raw) {
        if (raw == null || raw.isBlank()) {
            return List.of();
        }
        return Arrays.stream(raw.split("[,;\\s]+"))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .distinct()
                .toList();
    }

    private Map<String, Object> generate(ScheduledReport.ReportType type) {
        if (type == null) {
            return analyticsService.userGrowth(null, null);
        }
        return switch (type) {
            case USER_GROWTH -> analyticsService.userGrowth("accountType", "30d");
            case MATCHING -> analyticsService.matchingAnalytics();
            case MARKETPLACE -> analyticsService.marketplaceAnalytics();
            case REVENUE -> analyticsService.revenueAnalytics();
            case SAFETY -> analyticsService.safetyAnalytics();
            case GEO_DISTRIBUTION -> analyticsService.geoDistribution();
        };
    }

    private String prettyName(ScheduledReport.ReportType type) {
        if (type == null) {
            return "Analytics";
        }
        return switch (type) {
            case USER_GROWTH -> "User growth";
            case MATCHING -> "Matching";
            case MARKETPLACE -> "Marketplace";
            case REVENUE -> "Revenue";
            case SAFETY -> "Safety";
            case GEO_DISTRIBUTION -> "Geographic distribution";
        };
    }

    private String renderHtml(String reportName, Map<String, Object> data) {
        StringBuilder sb = new StringBuilder();
        sb.append("<p style=\"font-size:15px;line-height:1.6;color:#475569;margin:0 0 16px;font-family:'DM Serif Display',Georgia,Cambria,serif;\">")
                .append("Scheduled snapshot of <strong>").append(escape(reportName)).append("</strong>.</p>");
        sb.append("<table style=\"width:100%;border-collapse:collapse;font-family:'DM Serif Display',Georgia,Cambria,serif;font-size:13px;color:#334155;\">");
        data.forEach((k, v) -> {
            String label = k.replaceAll("([a-z])([A-Z])", "$1 $2");
            sb.append("<tr>")
                    .append("<td style=\"padding:6px 8px;border-bottom:1px solid #e2e8f0;font-weight:600;color:#0b1220;\">")
                    .append(escape(label)).append("</td>")
                    .append("<td style=\"padding:6px 8px;border-bottom:1px solid #e2e8f0;\">")
                    .append(escape(stringify(v))).append("</td></tr>");
        });
        sb.append("</table>");
        return sb.toString();
    }

    private String stringify(Object value) {
        if (value == null) {
            return "";
        }
        if (value instanceof Map) {
            StringBuilder sb = new StringBuilder();
            ((Map<?, ?>) value).forEach((k, v) -> sb.append(k).append(": ").append(v).append("; "));
            return sb.toString();
        }
        if (value instanceof List) {
            List<?> items = (List<?>) value;
            if (items.size() <= 8) {
                return items.toString();
            }
            return items.subList(0, 8).toString() + " (… +" + (items.size() - 8) + " more)";
        }
        return String.valueOf(value);
    }

    private String escape(String s) {
        return s == null ? "" : s.replace("&", "&amp;").replace("<", "&lt;")
                .replace(">", "&gt;").replace("\"", "&quot;");
    }
}