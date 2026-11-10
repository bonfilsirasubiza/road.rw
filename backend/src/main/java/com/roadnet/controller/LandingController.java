package com.roadnet.controller;

import com.roadnet.service.LandingService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Public, unauthenticated read endpoint backing the marketing landing page.
 * Exposes only aggregate counts and real public moments — see
 * {@link LandingService} for the projection guarantees.
 */
@RestController
@RequestMapping("/api/public")
public class LandingController {

    private final LandingService landingService;

    public LandingController(LandingService landingService) {
        this.landingService = landingService;
    }

    @GetMapping("/landing")
    public ResponseEntity<Map<String, Object>> landing() {
        return ResponseEntity.ok(landingService.snapshot());
    }
}
