package com.roadnet.support;

import com.roadnet.model.User;
import com.roadnet.model.enums.Role;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Proves the shared integration-test harness itself works: the container-backed
 * database is migrated by Flyway, the factory persists against real constraints,
 * the JWT helper drives the real security chain, and the clock is controllable.
 * If this test is green, later feature tests can trust the base class.
 */
class IntegrationTestSupportSmokeTest extends AbstractIntegrationTest {

    @Test
    void flywayMigratedTheContainerSchema() {
        long applied = db.count("SELECT count(*) FROM flyway_schema_history WHERE success = true");
        assertThat(applied).as("Flyway applied migrations").isGreaterThan(0);
    }

    @Test
    void factoryWritesRowsThatSurviveInTheDatabase() {
        User user = data.createUser(Role.FINANCE_ADMIN);

        assertThat(user.getId()).isNotNull();
        assertThat(db.count("SELECT count(*) FROM users WHERE id = ?", user.getId())).isEqualTo(1);
        assertThat(db.text("SELECT role FROM users WHERE id = ?", user.getId()))
                .isEqualTo("FINANCE_ADMIN");
    }

    @Test
    void authenticatedRequestReachesTheRealFilterChain() throws Exception {
        User user = data.createUser();

        mockMvc.perform(get("/api/me").with(as(user)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(user.getEmail()));
    }

    @Test
    void unauthenticatedRequestIsRejected() throws Exception {
        mockMvc.perform(get("/api/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void clockStartsAtTheReferenceInstant() {
        assertThat(clock.instant()).isEqualTo(MutableClock.DEFAULT_INSTANT);
        clock.advance(java.time.Duration.ofHours(3));
        assertThat(clock.instant()).isEqualTo(MutableClock.DEFAULT_INSTANT.plus(java.time.Duration.ofHours(3)));
    }
}
