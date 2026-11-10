package com.roadnet.controller.provider;

import com.roadnet.dto.provider.ProviderDashboardResponse;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.provider.DashboardService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/provider/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping
    public ProviderDashboardResponse dashboard() {
        return dashboardService.build(CurrentUser.get());
    }
}