package com.roadnet.controller.report;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/reports")
public class ReportController {
    @GetMapping("/categories")
    public ResponseEntity<?> categories() {
        return ResponseEntity.ok(List.of(
                Map.of("code", "HARASSMENT", "name", "Harassment/abuse", "severity", "HIGH"),
                Map.of("code", "SCAM", "name", "Scam/fraud/money requests", "severity", "CRITICAL"),
                Map.of("code", "FAKE_PROFILE", "name", "Fake profile/impersonation", "severity", "HIGH"),
                Map.of("code", "PRIVACY_VIOLATION", "name", "Stolen photos/privacy violation", "severity", "CRITICAL"),
                Map.of("code", "INAPPROPRIATE", "name", "Inappropriate/sexual content", "severity", "HIGH"),
                Map.of("code", "HATE_SPEECH", "name", "Hate speech/discrimination", "severity", "HIGH"),
                Map.of("code", "THREATS", "name", "Threats/violence", "severity", "CRITICAL"),
                Map.of("code", "CHILD_SAFETY", "name", "Child safety", "severity", "CRITICAL"),
                Map.of("code", "SPAM", "name", "Spam/unwanted ads", "severity", "MEDIUM"),
                Map.of("code", "OTHER", "name", "Other", "severity", "MEDIUM")
        ));
    }

    @GetMapping("/policy")
    public ResponseEntity<?> policy() {
        return ResponseEntity.ok(Map.of("slug", "crime-and-punishment", "title", "What is not allowed and what happens", "content", "# Crime and Punishment Policy\n\nLegal references marked \"to be verified by a lawyer\".\n\n## Safety Tips\n- Never send money to strangers\n- Meet in public places\n- Use block and report features"));
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody Map<String, Object> body) {
        String ref = "RPT-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        return ResponseEntity.ok(Map.of("referenceNumber", ref, "status", "RECEIVED", "message", "Report submitted"));
    }
}
