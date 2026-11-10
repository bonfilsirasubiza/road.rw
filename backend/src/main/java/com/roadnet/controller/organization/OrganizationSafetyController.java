package com.roadnet.controller.organization;

import com.roadnet.dto.organization.OrganizationSafetyReportResponse;
import com.roadnet.model.provider.ReportStatus;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.organization.OrganizationSafetyService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/organization/safety")
public class OrganizationSafetyController {

    private final OrganizationSafetyService safetyService;

    public OrganizationSafetyController(OrganizationSafetyService safetyService) {
        this.safetyService = safetyService;
    }

    @GetMapping("/overview")
    public Map<String, Object> overview() {
        return safetyService.overview(CurrentUser.get());
    }

    @GetMapping("/reports")
    public List<OrganizationSafetyReportResponse> reports(@RequestParam(required = false) Long profileId,
                                                          @RequestParam(required = false) String status) {
        return safetyService.listAgainstRoster(CurrentUser.get(), profileId, status);
    }

    @PutMapping("/reports/{id}/resolve")
    public OrganizationSafetyReportResponse resolve(@PathVariable Long id) {
        return safetyService.act(CurrentUser.get(), id, ReportStatus.RESOLVED);
    }

    @PutMapping("/reports/{id}/dismiss")
    public OrganizationSafetyReportResponse dismiss(@PathVariable Long id) {
        return safetyService.act(CurrentUser.get(), id, ReportStatus.DISMISSED);
    }
}