package com.roadnet.controller;

import com.roadnet.security.CurrentUser;
import com.roadnet.service.AccessFormulaService;
import com.roadnet.service.PlanSubscriptionService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Road.rw subscription & Access Formula (§11, §15).
 * Subscription opens the door; Road Status determines how far you can go.
 */
@RestController
@RequestMapping("/api/subscription")
public class SubscriptionController {

    private final PlanSubscriptionService planService;
    private final AccessFormulaService accessFormula;
    private final com.roadnet.service.SubscriptionServiceCatalog serviceCatalog;

    public SubscriptionController(PlanSubscriptionService planService, AccessFormulaService accessFormula,
                                  com.roadnet.service.SubscriptionServiceCatalog serviceCatalog) {
        this.planService = planService;
        this.accessFormula = accessFormula;
        this.serviceCatalog = serviceCatalog;
    }

    @GetMapping
    public Map<String, Object> current() {
        return planService.current(CurrentUser.get().getId());
    }

    @GetMapping("/plans")
    public Object plans() {
        return planService.plans();
    }

    @GetMapping("/access")
    public Map<String, Object> access() {
        return accessFormula.access(CurrentUser.get().getId());
    }

    @GetMapping("/services")
    public Map<String, Object> services() {
        java.util.Map<String, Object> m = new java.util.LinkedHashMap<>();
        m.put("categories", serviceCatalog.categories());
        m.put("services", serviceCatalog.catalog());
        return m;
    }

    @PostMapping("/purchase")
    public Map<String, Object> purchase(@RequestBody Map<String, String> body) {
        return planService.purchase(CurrentUser.get().getId(), body.get("plan"));
    }
}