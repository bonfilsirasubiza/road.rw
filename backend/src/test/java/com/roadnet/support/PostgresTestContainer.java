package com.roadnet.support;

import org.testcontainers.DockerClientFactory;
import org.testcontainers.containers.PostgreSQLContainer;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.sql.Statement;

/**
 * A single PostgreSQL database shared by every integration test in the JVM.
 *
 * <p>When Docker is available a pinned {@code postgres:18-alpine} container is
 * started and reused for the whole suite. When Docker is not available the suite
 * falls back to a freshly recreated database on the local PostgreSQL server.
 * Either way Flyway migrates the real {@code V1..Vn} migrations, so tests run
 * against the exact schema production runs against - never H2.
 */
public final class PostgresTestContainer {

    private static final String LOCAL_HOST = "localhost";
    private static final String LOCAL_PORT = "5432";
    private static final String LOCAL_USER = "postgres";
    private static final String LOCAL_ADMIN_DATABASE = "postgres";
    private static final String LOCAL_DATABASE = "roadnet_integration_test";

    private static final PostgreSQLContainer<?> CONTAINER;
    private static final String LOCAL_PASSWORD;

    static {
        if (DockerClientFactory.instance().isDockerAvailable()) {
            CONTAINER = new PostgreSQLContainer<>("postgres:18-alpine")
                    .withDatabaseName("roadnet_test")
                    .withUsername("postgres")
                    .withPassword("postgres");
            CONTAINER.start();
            LOCAL_PASSWORD = null;
        } else {
            CONTAINER = null;
            LOCAL_PASSWORD = prepareLocalDatabase();
        }
    }

    private PostgresTestContainer() {
    }

    public static String jdbcUrl() {
        return CONTAINER != null
                ? CONTAINER.getJdbcUrl()
                : "jdbc:postgresql://" + LOCAL_HOST + ":" + LOCAL_PORT + "/" + LOCAL_DATABASE;
    }

    public static String username() {
        return CONTAINER != null ? CONTAINER.getUsername() : LOCAL_USER;
    }

    public static String password() {
        return CONTAINER != null ? CONTAINER.getPassword() : LOCAL_PASSWORD;
    }

    private static String prepareLocalDatabase() {
        SQLException lastFailure = null;
        for (String candidate : passwordCandidates()) {
            try (Connection connection = DriverManager.getConnection(
                    "jdbc:postgresql://" + LOCAL_HOST + ":" + LOCAL_PORT + "/" + LOCAL_ADMIN_DATABASE,
                    LOCAL_USER, candidate);
                 Statement statement = connection.createStatement()) {
                statement.execute("DROP DATABASE IF EXISTS " + LOCAL_DATABASE + " WITH (FORCE)");
                statement.execute("CREATE DATABASE " + LOCAL_DATABASE);
                return candidate;
            } catch (SQLException ex) {
                lastFailure = ex;
            }
        }
        throw new IllegalStateException(
                "Docker is unavailable and local PostgreSQL at " + LOCAL_HOST + ":" + LOCAL_PORT
                        + " could not be prepared. Start Docker or provide a reachable local PostgreSQL.",
                lastFailure);
    }

    private static String[] passwordCandidates() {
        String env = System.getenv("DB_PASSWORD");
        if (env != null && !env.isBlank()) {
            return new String[]{env, "postgres123", "postgres"};
        }
        return new String[]{"postgres123", "postgres"};
    }
}
