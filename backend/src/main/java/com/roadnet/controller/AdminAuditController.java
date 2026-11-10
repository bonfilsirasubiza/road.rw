package com.roadnet.controller;

import com.roadnet.model.AuditLog;
import com.roadnet.service.AuditService;
import com.roadnet.exception.ApiException;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeParseException;
import java.util.LinkedHashMap;
import java.util.Map;

/** Read-only audit trail browser: filter, paginate and export to CSV. */
@RestController
@RequestMapping("/api/admin/audit-log")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class AdminAuditController {

    private final AuditService auditService;

    public AdminAuditController(AuditService auditService) {
        this.auditService = auditService;
    }

    @GetMapping
    public Map<String, Object> list(@RequestParam(required = false) Long adminUserId,
                                    @RequestParam(required = false) String action,
                                    @RequestParam(required = false) String entityType,
                                    @RequestParam(required = false) String dateFrom,
                                    @RequestParam(required = false) String dateTo,
                                    @RequestParam(defaultValue = "0") int page,
                                    @RequestParam(defaultValue = "25") int size) {
        Page<AuditLog> result = auditService.findFiltered(adminUserId, blankToNull(action),
                blankToNull(entityType), startOfRange(dateFrom), endOfRange(dateTo), page, size);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("content", result.getContent());
        out.put("page", result.getNumber());
        out.put("size", result.getSize());
        out.put("totalElements", result.getTotalElements());
        out.put("totalPages", result.getTotalPages());
        return out;
    }

    @GetMapping("/export")
    public ResponseEntity<byte[]> export(@RequestParam(required = false) Long adminUserId,
                                         @RequestParam(required = false) String action,
                                         @RequestParam(required = false) String entityType,
                                         @RequestParam(required = false) String dateFrom,
                                         @RequestParam(required = false) String dateTo) {
        String csv = auditService.exportCsv(adminUserId, blankToNull(action), blankToNull(entityType),
                startOfRange(dateFrom), endOfRange(dateTo), 10000);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"audit-log.csv\"")
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .body(csv.getBytes(StandardCharsets.UTF_8));
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private LocalDateTime startOfRange(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return parse(value, false);
    }

    private LocalDateTime endOfRange(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return parse(value, true);
    }

    /** Accepts a plain date (whole day) or a full ISO date-time. */
    private LocalDateTime parse(String value, boolean end) {
        String trimmed = value.trim();
        try {
            return LocalDateTime.parse(trimmed);
        } catch (DateTimeParseException ignored) {
            // fall through to a date-only value
        }
        try {
            LocalDate date = LocalDate.parse(trimmed);
            return end ? date.atTime(23, 59, 59) : date.atStartOfDay();
        } catch (DateTimeParseException ex) {
            throw new ApiException("Dates must be ISO dates or date-times", HttpStatus.BAD_REQUEST);
        }
    }
}
