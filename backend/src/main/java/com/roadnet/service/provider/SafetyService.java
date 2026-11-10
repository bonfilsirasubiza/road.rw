package com.roadnet.service.provider;

import com.roadnet.dto.provider.SafetyReportRequest;
import com.roadnet.dto.provider.SafetyReportResponse;
import com.roadnet.dto.provider.SafetySummaryResponse;
import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.model.provider.ReportStatus;
import com.roadnet.model.provider.ReportType;
import com.roadnet.model.provider.SafetyReport;
import com.roadnet.repository.UserRepository;
import com.roadnet.repository.provider.SafetyReportRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service("providerSafetyService")
public class SafetyService {

    private final SafetyReportRepository reportRepository;
    private final UserRepository userRepository;

    public SafetyService(SafetyReportRepository reportRepository, UserRepository userRepository) {
        this.reportRepository = reportRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public SafetyReportResponse report(User reporter, SafetyReportRequest request) {
        if (request == null || request.getTargetUserId() == null) {
            throw new ApiException("targetUserId is required", HttpStatus.BAD_REQUEST);
        }
        if (request.getTargetUserId().equals(reporter.getId())) {
            throw new ApiException("You cannot report yourself", HttpStatus.BAD_REQUEST);
        }
        userRepository.findById(request.getTargetUserId())
                .orElseThrow(() -> new ApiException("Target user not found", HttpStatus.NOT_FOUND));
        ReportType type = parseType(request.getType());
        SafetyReport report = new SafetyReport();
        report.setReporterUserId(reporter.getId());
        report.setTargetUserId(request.getTargetUserId());
        report.setType(type);
        report.setCategory(request.getCategory());
        report.setDescription(request.getDescription());
        report.setStatus(ReportStatus.OPEN);
        return toResponse(reportRepository.save(report));
    }

    @Transactional
    public SafetySummaryResponse summary(User user) {
        List<SafetyReport> reports = reportRepository.findByReporterUserIdOrderByCreatedAtDesc(user.getId());
        SafetySummaryResponse response = new SafetySummaryResponse();
        response.setTotalReports(reports.size());
        response.setOpenReports(reportRepository.countByReporterUserIdAndStatus(user.getId(), ReportStatus.OPEN));
        response.setBlockedUsers(reportRepository.countByReporterUserIdAndType(user.getId(), ReportType.BLOCK));
        response.setReports(reports.stream().map(this::toResponse).toList());
        return response;
    }

    private SafetyReportResponse toResponse(SafetyReport report) {
        SafetyReportResponse response = new SafetyReportResponse();
        response.setId(report.getId());
        response.setTargetUserId(report.getTargetUserId());
        response.setType(report.getType() == null ? null : report.getType().name());
        response.setCategory(report.getCategory());
        response.setDescription(report.getDescription());
        response.setStatus(report.getStatus() == null ? null : report.getStatus().name());
        response.setCreatedAt(report.getCreatedAt() == null ? null : report.getCreatedAt().toString());
        return response;
    }

    private ReportType parseType(String raw) {
        try {
            return raw == null || raw.isBlank() ? ReportType.REPORT : ReportType.valueOf(raw.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new ApiException("Invalid report type: " + raw, HttpStatus.BAD_REQUEST);
        }
    }
}