package com.roadnet.controller.cityhub;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController("cityHubsListController")
@RequestMapping("/api/city-hubs")
public class CityHubController {
    @GetMapping
    public ResponseEntity<?> list() {
        return ResponseEntity.ok(List.of(
                Map.of("id", 1, "cityName", "Kigali", "countryName", "Rwanda", "slug", "kigali", "experiencesCount", 0, "businessesCount", 0, "eventsCount", 0),
                Map.of("id", 2, "cityName", "Nairobi", "countryName", "Kenya", "slug", "nairobi", "experiencesCount", 0, "businessesCount", 0, "eventsCount", 0),
                Map.of("id", 3, "cityName", "Dar es Salaam", "countryName", "Tanzania", "slug", "dar-es-salaam", "experiencesCount", 0, "businessesCount", 0, "eventsCount", 0)
        ));
    }

    @GetMapping("/{slug}")
    public ResponseEntity<?> get(@PathVariable String slug) {
        return ResponseEntity.ok(Map.of(
                "slug", slug,
                "cityName", slug.substring(0,1).toUpperCase() + slug.substring(1),
                "experiences", List.of(),
                "businesses", List.of(),
                "events", List.of()
        ));
    }
}
