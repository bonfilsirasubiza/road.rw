package com.roadnet.support;

import org.springframework.jdbc.core.JdbcTemplate;

/**
 * Reads raw database state so a test can assert what the code actually
 * committed, independent of JPA caching or entity mappings.
 */
public class DbAssert {

    private final JdbcTemplate jdbc;

    public DbAssert(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public long count(String sql, Object... args) {
        Long value = jdbc.queryForObject(sql, Long.class, args);
        return value == null ? 0L : value;
    }

    public Long number(String sql, Object... args) {
        return jdbc.queryForObject(sql, Long.class, args);
    }

    public String text(String sql, Object... args) {
        return jdbc.queryForObject(sql, String.class, args);
    }

    /** Executes a statement (e.g. a fixture insert) and returns affected rows. */
    public int update(String sql, Object... args) {
        return jdbc.update(sql, args);
    }
}
