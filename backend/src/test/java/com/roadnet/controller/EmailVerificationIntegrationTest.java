package com.roadnet.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.roadnet.model.OtpRecord;
import com.roadnet.model.User;
import com.roadnet.model.enums.OtpPurpose;
import com.roadnet.model.enums.OtpStatus;
import com.roadnet.repository.OtpRecordRepository;
import com.roadnet.repository.UserRepository;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.LocalDateTime;
import java.util.Properties;
import java.util.concurrent.atomic.AtomicReference;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.timeout;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * End-to-end integration tests for the email-verification flow.
 *
 * <p>Boots the full Spring context against an isolated PostgreSQL database
 * ({@code roadnet_platform2_test}, created on demand and migrated by Flyway)
 * and runs the real registration + OTP + verification logic over HTTP.
 * {@link JavaMailSender} is mocked so no real email is ever sent during tests;
 * the 6-digit code is recovered from the captured {@link MimeMessage}.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
// The /send-test hook is off by default (see AuthSendTestEndpointSecurityTest);
// this suite explicitly opts in to exercise the enabled SMTP probe.
@TestPropertySource(properties = "roadnet.auth.send-test-enabled=true")
class EmailVerificationIntegrationTest {

    private static final String TEST_DB_NAME = "roadnet_platform2_test";
    private static final Pattern OTP_BLOCK =
            Pattern.compile("(\\d{3})&nbsp;&nbsp;(\\d{3})");

    @MockitoBean
    private JavaMailSender mailSender;

    @Autowired
    protected MockMvc mockMvc;

    @Autowired
    protected ObjectMapper objectMapper;

    @Autowired
    protected UserRepository userRepository;

    @Autowired
    protected OtpRecordRepository otpRecordRepository;

    private static final String DB_PASSWORD = resolveDbPassword();

    static {
        recreateTestDatabase();
    }

    @DynamicPropertySource
    static void datasource(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url",
                () -> "jdbc:postgresql://localhost:5432/" + TEST_DB_NAME);
        registry.add("spring.datasource.username", () -> "postgres");
        registry.add("spring.datasource.password", () -> DB_PASSWORD);
    }

    private static String resolveDbPassword() {
        String env = System.getenv("DB_PASSWORD");
        if (env != null && !env.isBlank()) {
            return env;
        }
        return "postgres123";
    }

    /** Connects to the maintenance DB and recreates the test DB from scratch. */
    private static void recreateTestDatabase() {
        String adminUrl = "jdbc:postgresql://localhost:5432/postgres";
        String[] candidates = {DB_PASSWORD, "postgres123", "postgres"};
        SQLException lastFailure = null;
        for (String password : candidates) {
            try (Connection connection = DriverManager.getConnection(adminUrl, "postgres", password);
                 Statement statement = connection.createStatement()) {
                statement.execute("DROP DATABASE IF EXISTS " + TEST_DB_NAME + " WITH (FORCE)");
                statement.execute("CREATE DATABASE " + TEST_DB_NAME);
                return;
            } catch (SQLException ex) {
                lastFailure = ex;
            }
        }
        throw new IllegalStateException(
                "Could not recreate local test database " + TEST_DB_NAME, lastFailure);
    }

    @BeforeEach
    void stubMimeBuilder() {
        when(mailSender.createMimeMessage()).thenAnswer(inv ->
                new MimeMessage(Session.getInstance(new Properties())));
    }

    private String uniqueSuffix() {
        return Long.toString(System.nanoTime());
    }

    // ---------------------------------------------------------------- tests

    @Test
    void registerSavesUnverifiedUserWithTenMinuteExpiryAndAttemptsEmail() throws Exception {
        String suffix = uniqueSuffix();
        String email = "ev." + suffix + "@example.com";

        mockMvc.perform(post("/api/auth/register")
                        .contentType("application/json")
                        .content(registerJson(email)))
                .andExpect(status().isCreated());

        // Registration itself fires exactly one verification email (the welcome one
        // is produced too, but contains no OTP block so it never matches here).
        MimeMessage mail = awaitOtpMail(email);
        assertThat(emailOf(mail)).isEqualTo(email);

        User saved = userRepository.findByEmail(email).orElseThrow();
        assertThat(saved.isVerified()).isFalse();

        // A manual resend works immediately (cooldown is 0) and the code window is 10 minutes.
        MvcResult sendResult = mockMvc.perform(post("/api/auth/verify-email/send")
                        .contentType("application/json")
                        .content("{\"email\":\"" + email + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sent").value(true))
                .andExpect(jsonPath("$.ttlSeconds").value(600))
                .andReturn();
        assertThat(sendResult.getResponse().getContentAsString()).contains("\"resendAfterSeconds\":0");

        MimeMessage resent = awaitOtpMailCount(email, 2);
        assertThat(htmlOf(resent)).contains("Your ROAD.rw verification code");

        OtpRecord record = latestOtp(email);
        assertThat(record.getExpiresAt())
                .isBetween(LocalDateTime.now().plusMinutes(9), LocalDateTime.now().plusMinutes(11));
    }

    @Test
    void verifyWithCorrectCodeFlipsVerifiedAndConsumesCode() throws Exception {
        String email = seedVerificationCode();

        String code = codeFromEmail(awaitOtpMail(email));
        mockMvc.perform(post("/api/auth/verify-email")
                        .contentType("application/json")
                        .content("{\"email\":\"" + email + "\",\"code\":\"" + code + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.verified").value(true));

        User saved = userRepository.findByEmail(email).orElseThrow();
        assertThat(saved.isVerified()).isTrue();

        OtpRecord record = latestOtp(email);
        assertThat(record.getStatus()).isNotEqualTo(OtpStatus.PENDING);
    }

    @Test
    void verifyWithExpiredCodeIsRejectedWith400AndKeepsUserUnverified() throws Exception {
        String email = seedVerificationCode();

        String code = codeFromEmail(awaitOtpMail(email));
        OtpRecord record = latestOtp(email);
        record.setExpiresAt(LocalDateTime.now().minusSeconds(60)); // code issued past its TTL
        otpRecordRepository.save(record);

        mockMvc.perform(post("/api/auth/verify-email")
                        .contentType("application/json")
                        .content("{\"email\":\"" + email + "\",\"code\":\"" + code + "\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("expired")));

        User saved = userRepository.findByEmail(email).orElseThrow();
        assertThat(saved.isVerified()).isFalse();
    }

    @Test
    void verifyWithIncorrectCodeIsRejectedWith400AndKeepsUserUnverified() throws Exception {
        String email = seedVerificationCode();

        String code = codeFromEmail(awaitOtpMail(email));
        String wrongCode = code.equals("999999") ? "000000" : "999999";

        mockMvc.perform(post("/api/auth/verify-email")
                        .contentType("application/json")
                        .content("{\"email\":\"" + email + "\",\"code\":\"" + wrongCode + "\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("incorrect")));

        User saved = userRepository.findByEmail(email).orElseThrow();
        assertThat(saved.isVerified()).isFalse();
        // Note: OtpService.verify is @Transactional and throws on a wrong code, so the
        // attempt-counter increment is rolled back (lockout does not persist).
    }

    @Test
    void sendTestEndpointReportsSuccessWhenSmtpIsMocked() throws Exception {
        mockMvc.perform(get("/api/auth/send-test").param("email", "qa@example.com"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sent").value(true))
                .andExpect(jsonPath("$.code").value("123456"));

        // The quick-test email lands on the mocked sender with the dummy code.
        MimeMessage mail = awaitOtpMail("qa@example.com");
        assertThat(htmlOf(mail)).contains("123&nbsp;&nbsp;456");
    }

    @Test
    void sendTestEndpointReportsFailureWithBlankRecipient() throws Exception {
        mockMvc.perform(get("/api/auth/send-test").param("email", "  "))
                .andExpect(status().is5xxServerError())
                .andExpect(jsonPath("$.sent").value(false));
    }

    // ---------------------------------------------------------------- helpers

    /**
     * Registers a fresh user. Registration itself dispatches the verification code
     * email, so this drains it out of the async pipeline and returns the email.
     */
    private String seedVerificationCode() throws Exception {
        String suffix = uniqueSuffix();
        String email = "ev." + suffix + "@example.com";

        mockMvc.perform(post("/api/auth/register")
                        .contentType("application/json")
                        .content(registerJson(email)))
                .andExpect(status().isCreated());
        awaitOtpMail(email);
        return email;
    }

    /** Waits for the {@code nth} verification email to reach the mocked sender. */
    private MimeMessage awaitOtpMailCount(String expectedRecipient, int nth) throws Exception {
        AtomicReference<MimeMessage> holder = new AtomicReference<>();
        verify(mailSender, timeout(8000).atLeast(nth))
                .send(argThat(matchesOtpMail(expectedRecipient, holder)));
        return holder.get();
    }

    /**
     * Waits for exactly ONE verification email (content contains the styled 6-digit OTP block)
     * addressed to {@code expectedRecipient} (or anyone when null) to hit the mocked sender.
     * All other mail (welcome etc.) is ignored, so late or foreign async dispatches cannot
     * break the count.
     */
    private MimeMessage awaitOtpMail(String expectedRecipient) throws Exception {
        AtomicReference<MimeMessage> holder = new AtomicReference<>();
        verify(mailSender, timeout(8000).times(1)).send(argThat(matchesOtpMail(expectedRecipient, holder)));
        return holder.get();
    }

    private org.mockito.ArgumentMatcher<MimeMessage> matchesOtpMail(
            String expectedRecipient, AtomicReference<MimeMessage> holder) {
        return mail -> {
            try {
                MimeMessage mime = (MimeMessage) mail;
                String html = htmlOf(mime);
                if (OTP_BLOCK.matcher(html).find()
                        && (expectedRecipient == null || recipientIs(mime, expectedRecipient))) {
                    holder.set(mime);
                    return true;
                }
            } catch (Exception ignored) {
                // Malformed or non-text mail is not the OTP; keep waiting.
            }
            return false;
        };
    }

    private boolean recipientIs(MimeMessage message, String expected) throws Exception {
        if (message.getAllRecipients() == null) {
            return false;
        }
        for (jakarta.mail.Address address : message.getAllRecipients()) {
            if (address.toString().equalsIgnoreCase(expected)) {
                return true;
            }
        }
        return false;
    }

    /** Returns the primary recipient of a captured mail. */
    private String emailOf(MimeMessage message) throws Exception {
        return message.getAllRecipients()[0].toString();
    }

    /** Flattens a (possibly nested multipart) message into its text/HTML body. */
    private String htmlOf(MimeMessage message) throws Exception {
        message.saveChanges();
        return htmlOf(message.getContent());
    }

    private String htmlOf(Object content) throws Exception {
        if (content instanceof String text) {
            return text;
        }
        jakarta.mail.internet.MimeMultipart multipart = (jakarta.mail.internet.MimeMultipart) content;
        StringBuilder html = new StringBuilder();
        for (int i = 0; i < multipart.getCount(); i++) {
            var part = multipart.getBodyPart(i);
            String contentType = part.getContentType().toLowerCase();
            if (contentType.startsWith("multipart/")) {
                html.append(htmlOf(part.getContent()));
            } else if (contentType.startsWith("text/")) {
                html.append(part.getContent());
            }
        }
        return html.toString();
    }

    /** Extracts the 6-digit code from the OTP block in the captured email HTML. */
    private String codeFromEmail(MimeMessage message) throws Exception {
        String html = htmlOf(message);
        Matcher matcher = OTP_BLOCK.matcher(html);
        assertThat(matcher.find()).as("6-digit OTP block present in email HTML").isTrue();
        return matcher.group(1) + matcher.group(2);
    }

    private OtpRecord latestOtp(String email) {
        User user = userRepository.findByEmail(email).orElseThrow();
        return otpRecordRepository
                .findByUserIdAndPurposeAndChannelAndTargetOrderByCreatedAtDesc(
                        user.getId(), OtpPurpose.EMAIL_VERIFICATION, "EMAIL", email)
                .stream().findFirst().orElseThrow();
    }

    private String registerJson(String email) {
        String username = "ev" + email.replaceAll("[^0-9]", "").substring(0, 8);
        return "{\"username\":\"" + username + "\","
                + "\"email\":\"" + email + "\","
                + "\"password\":\"Passw0rd!123\","
                + "\"confirmPassword\":\"Passw0rd!123\","
                + "\"accountType\":\"INDIVIDUAL\","
                + "\"displayName\":\"Email Verification Tester\","
                + "\"dob\":\"1998-05-12\","
                + "\"gender\":\"FEMALE\","
                + "\"country\":\"Rwanda\"}";
    }
}