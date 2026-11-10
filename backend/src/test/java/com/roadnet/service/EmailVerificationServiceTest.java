package com.roadnet.service;

import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import jakarta.mail.internet.MimeMultipart;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDateTime;
import java.util.Properties;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Unit tests for the email-verification mail path ({@link MailService}).
 *
 * <p>Verifies that when the verification code is emailed:
 * <ul>
 *   <li>{@code JavaMailSender#send(MimeMessage)} is invoked exactly once,</li>
 *   <li>the message is HTML and addressed to the correct recipient,</li>
 *   <li>the subject mentions email verification,</li>
 *   <li>the HTML body contains the generated 6-digit code.</li>
 * </ul>
 * Also covers the {@code sendTestCode} quick-test path used by
 * {@code GET /api/auth/send-test}.
 */
class EmailVerificationServiceTest {

    private final JavaMailSender mailSender = mock(JavaMailSender.class);

    private MailService service(boolean enabled) {
        MailService svc = new MailService(mailSender);
        ReflectionTestUtils.setField(svc, "enabled", enabled);
        ReflectionTestUtils.setField(svc, "from", "no-reply@road.rw");
        ReflectionTestUtils.setField(svc, "fromName", "ROAD.rw");
        ReflectionTestUtils.setField(svc, "frontendUrl", "https://road.rw");
        return svc;
    }

    private MimeMessage stubMime() {
        MimeMessage captured = new MimeMessage(Session.getInstance(new Properties()));
        when(mailSender.createMimeMessage()).thenReturn(captured);
        return captured;
    }

    private String htmlOf(MimeMessage message) throws Exception {
        return htmlOf(message.getContent());
    }

    private String htmlOf(Object content) throws Exception {
        if (content instanceof String text) {
            return text;
        }
        MimeMultipart multipart = (MimeMultipart) content;
        for (int i = 0; i < multipart.getCount(); i++) {
            var part = multipart.getBodyPart(i);
            String contentType = part.getContentType().toLowerCase();
            if (contentType.startsWith("multipart/")) {
                String nested = htmlOf(part.getContent());
                if (nested != null) {
                    return nested;
                }
            } else if (contentType.startsWith("text/html")) {
                return (String) part.getContent();
            }
        }
        return null;
    }

    @BeforeEach
    void setUp() {
        // JavaMailSender#send(...) is void; nothing to stub — it only records the invocation.
    }

    @Test
    void verificationCodeEmailSendsExactlyOnceWithRecipientSubjectAndCode() throws Exception {
        MailService svc = service(true);
        MimeMessage captured = stubMime();
        String code = "483920";

        svc.sendEmailVerification("diane@example.com", code, "Diane",
                LocalDateTime.of(2026, 2, 2, 14, 30));

        verify(mailSender, times(1)).send(captured);
        captured.saveChanges();

        assertThat(captured.getAllRecipients()[0].toString()).isEqualTo("diane@example.com");
        assertThat(captured.getSubject()).contains("Verify your ROAD.rw email");
        assertThat(captured.getContentType()).startsWith("multipart/");

        String html = htmlOf(captured);
        assertThat(html)
                .contains("483&nbsp;&nbsp;920")
                .contains("This code expires 2 February 2026 at 14:30");
    }

    @Test
    void verificationCodeEmailAddsNoRealSendWhenDisabled() {
        MailService svc = service(false);
        stubMime();

        svc.sendEmailVerification("diane@example.com", "483920", "Diane",
                LocalDateTime.of(2026, 2, 2, 14, 30));

        verify(mailSender, times(0)).send(any(MimeMessage.class));
    }

    @Test
    void sendTestCodeWhenEnabledDeliversDummyCodeAndReportsSent() throws Exception {
        MailService svc = service(true);
        MimeMessage captured = stubMime();

        String result = svc.sendTestCode("qa@example.com");

        assertThat(result).isEqualTo("sent");
        verify(mailSender, times(1)).send(captured);
        captured.saveChanges();

        assertThat(captured.getAllRecipients()[0].toString()).isEqualTo("qa@example.com");
        String html = htmlOf(captured);
        assertThat(html).contains("123&nbsp;&nbsp;456");
    }

    @Test
    void sendTestCodeWhenDisabledReportsDisabledAndDoesNotSend() throws Exception {
        MailService svc = service(false);
        stubMime();

        String result = svc.sendTestCode("qa@example.com");

        assertThat(result).isEqualTo("disabled");
        verify(mailSender, times(0)).send(any(MimeMessage.class));
    }
}