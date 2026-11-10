package com.roadnet.controller.provider;

import com.roadnet.dto.provider.SafetyReportRequest;
import com.roadnet.dto.provider.SafetyReportResponse;
import com.roadnet.dto.provider.SafetySummaryResponse;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.provider.SafetyService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController("providerSafetyController")
@RequestMapping("/api/provider/safety")
public class SafetyController {

private final SafetyService safetyService;

public SafetyController(SafetyService safetyService) {
    this.safetyService = safetyService;
}

@PostMapping("/reports")
public ResponseEntity<SafetyReportResponse> report(@Valid @RequestBody SafetyReportRequest request) {
    return ResponseEntity.status(HttpStatus.CREATED)
            .body(safetyService.report(CurrentUser.get(), request));
}

@GetMapping("/me")
public SafetySummaryResponse summary() {
    return safetyService.summary(CurrentUser.get());
}

}