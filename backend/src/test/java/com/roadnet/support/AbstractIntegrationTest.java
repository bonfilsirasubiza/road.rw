package com.roadnet.support;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.roadnet.RoadnetApplication;
import com.roadnet.model.User;
import com.roadnet.security.JwtService;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.util.Properties;

import static org.mockito.Mockito.when;

/**
 * Base class for full-stack integration tests.
 *
 * <p>Boots the whole Spring context against a real PostgreSQL container
 * (shared across the suite) migrated by Flyway, with:
 * <ul>
 *   <li>a mocked {@link JavaMailSender} so no test ever sends mail;</li>
 *   <li>a {@link MutableClock} replacing the production {@link java.time.Clock};</li>
 *   <li>{@link TestDataFactory}, {@link DbAssert} and {@link JwtService} ready to use.</li>
 * </ul>
 *
 * <p>Subclasses make requests through {@link MockMvc} and authenticate with
 * {@link #tokenFor(User)} / {@link #as(User)}, which mint real JWTs so the real
 * security filter chain runs.
 */
@SpringBootTest(classes = RoadnetApplication.class)
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(TestSupportConfiguration.class)
public abstract class AbstractIntegrationTest {

    @Autowired
    protected MockMvc mockMvc;

    @Autowired
    protected ObjectMapper objectMapper;

    @Autowired
    protected JwtService jwtService;

    @Autowired
    protected TestDataFactory data;

    @Autowired
    protected DbAssert db;

    @Autowired
    protected MutableClock clock;

    @MockitoBean
    protected JavaMailSender mailSender;

    @DynamicPropertySource
    static void datasource(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", PostgresTestContainer::jdbcUrl);
        registry.add("spring.datasource.username", PostgresTestContainer::username);
        registry.add("spring.datasource.password", PostgresTestContainer::password);
        registry.add("spring.flyway.enabled", () -> true);
    }

    @BeforeEach
    void resetSharedState() {
        clock.reset();
        when(mailSender.createMimeMessage()).thenAnswer(
                invocation -> new MimeMessage(Session.getInstance(new Properties())));
    }

    /** A real bearer token for the given user, matching {@code JwtService.generateToken}. */
    protected String tokenFor(User user) {
        return jwtService.generateToken(user);
    }

    /** Adds {@code Authorization: Bearer <token>} for the given user to a request. */
    protected RequestPostProcessor as(User user) {
        String token = tokenFor(user);
        return request -> {
            request.addHeader("Authorization", "Bearer " + token);
            return request;
        };
    }
}
