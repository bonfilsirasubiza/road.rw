package com.roadnet.controller.advert;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/advertisements")
public class AdvertisementController {
    @GetMapping("/placements")
    public ResponseEntity<?> placements() {
        return ResponseEntity.ok(List.of(
                Map.of("code", "TOPBAR", "name", "Topbar announcement", "priceFrw", 5000),
                Map.of("code", "STORIES", "name", "Stories (sponsored)", "priceFrw", 10000),
                Map.of("code", "LANDING", "name", "Landing page", "priceFrw", 15000),
                Map.of("code", "DISCOVER", "name", "Discover feed/People cards", "priceFrw", 8000)
        ));
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody Map<String, Object> body) {
        return ResponseEntity.ok(Map.of("status", "PENDING", "message", "Ad submitted for review"));
    }

    @GetMapping("/mine")
    public ResponseEntity<?> mine() {
        return ResponseEntity.ok(List.of());
    }
}
