package com.roadnet.controller.reward;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController("rewardsLadderController")
@RequestMapping("/api/rewards")
public class RewardsController {
    @GetMapping("/ladder")
    public ResponseEntity<?> ladder() {
        return ResponseEntity.ok(List.of(
                Map.of("code", "ROOKIE", "name", "Rookie", "level", 1, "pointsRequired", 0),
                Map.of("code", "EXPLORER", "name", "Explorer", "level", 2, "pointsRequired", 500),
                Map.of("code", "ADVENTURER", "name", "Adventurer", "level", 3, "pointsRequired", 2000),
                Map.of("code", "CHAMPION", "name", "Champion", "level", 4, "pointsRequired", 5000),
                Map.of("code", "ROAD_STAR", "name", "Road Star", "level", 5, "pointsRequired", 10000)
        ));
    }

    @GetMapping("/cards/catalogue")
    public ResponseEntity<?> catalogue() {
        return ResponseEntity.ok(List.of());
    }
}
