package com.roadnet.support;

import com.roadnet.repository.UserRepository;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.core.JdbcTemplate;


/**
 * Test-only beans that {@link AbstractIntegrationTest} imports: a controllable
 * clock that replaces the production one, plus the fixture/assertion helpers.
 */
@TestConfiguration
public class TestSupportConfiguration {

    /**
     * Replaces the production {@link Clock} (from {@code ClockConfig}) for tests.
     * Being a {@link MutableClock} it also satisfies injection points that ask for
     * a {@code MutableClock} directly, so a single bean serves both.
     */
    @Bean
    @Primary
    public MutableClock mutableClock() {
        return MutableClock.startingAtDefault();
    }

    @Bean
    public TestDataFactory testDataFactory(UserRepository users) {
        return new TestDataFactory(users);
    }

    @Bean
    public DbAssert dbAssert(JdbcTemplate jdbcTemplate) {
        return new DbAssert(jdbcTemplate);
    }
}
