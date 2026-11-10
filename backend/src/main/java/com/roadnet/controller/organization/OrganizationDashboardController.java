package com.roadnet.controller.organization;

import com.roadnet.dto.organization.OrganizationDashboardResponse;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.organization.OrganizationDashboardService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/organization")
public class OrganizationDashboardController {

    private final OrganizationDashboardService dashboardService;

    public OrganizationDashboardController(OrganizationDashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/dashboard")
    public OrganizationDashboardResponse dashboard() {
        return dashboardService.dashboard(CurrentUser.get());
    }
}