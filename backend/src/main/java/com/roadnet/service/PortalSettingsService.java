package com.roadnet.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Read-only access to the Super-Admin configurable `settings` table.
 *
 * <p>Every price, threshold and limit is resolved here so the UI and the server
 * can never disagree about a number. Missing keys fall back to the documented
 * default instead of throwing, which keeps a fresh database usable.
 */
@Service
public class PortalSettingsService {

    private final JdbcTemplate jdbc;

    public PortalSettingsService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public String get(String key, String fallback) {
        try {
            List<String> rows = jdbc.queryForList(
                    "SELECT value FROM settings WHERE key = ?", String.class, key);
            if (rows.isEmpty() || rows.get(0) == null || rows.get(0).isBlank()) {
                return fallback;
            }
            return rows.get(0);
        } catch (Exception ex) {
            return fallback;
        }
    }

    public long getLong(String key, long fallback) {
        try {
            return Long.parseLong(get(key, String.valueOf(fallback)).trim());
        } catch (NumberFormatException ex) {
            return fallback;
        }
    }

    public boolean getBoolean(String key, boolean fallback) {
        return Boolean.parseBoolean(get(key, String.valueOf(fallback)));
    }

    public Map<String, String> publicSettings() {
        Map<String, String> out = new LinkedHashMap<>();
        try {
            jdbc.query("SELECT key, value FROM settings WHERE is_public = TRUE",
                    rs -> { out.put(rs.getString("key"), rs.getString("value")); });
        } catch (Exception ignored) {
            // A missing settings table is not fatal for the shell.
        }
        return out;
    }
}
