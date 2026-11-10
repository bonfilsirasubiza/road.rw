package com.roadnet.controller;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class HealthController {

    private final JdbcTemplate jdbcTemplate;

    public HealthController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping("/health")
    public Map<String, Object> health() {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("status", "ok");
        try {
            jdbcTemplate.queryForObject("SELECT 1", Integer.class);
            result.put("database", "up");
        } catch (Exception ex) {
            result.put("status", "degraded");
            result.put("database", "down");
        }
        result.put("timestamp", java.time.OffsetDateTime.now().toString());
        return result;
    }
}