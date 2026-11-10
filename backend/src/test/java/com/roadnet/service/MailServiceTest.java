package com.roadnet.service;

import com.roadnet.model.User;
import com.roadnet.model.enums.AccountType;
import jakarta.mail.internet.MimeMessage;
import jakarta.mail.internet.MimeMultipart;
import org.junit.jupiter.api.Test;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class MailServiceTest {

    private final JavaMailSender mailSender = mock(JavaMailSender.class);

    private MailService service(boolean enabled) {
        MailService svc = new MailService(mailSender);
        ReflectionTestUtils.setField(svc, "enabled", enabled);
        ReflectionTestUtils.setField(svc, "from", "no-reply@road.rw");
        ReflectionTestUtils.setField(svc, "fromName", "ROAD.rw");
        ReflectionTestUtils.setField(svc, "frontendUrl", "https://road.rw");
        return svc;
    }

    private User user(String displayName, String username, String email) {        User u = new User();
        u.setDisplayName(displayName);
        u.setUsername(username);
        u.setEmail(email);
        u.setAccountType(AccountType.INDIVIDUAL);
        u.setCreatedAt(LocalDateTime.of(2026, 1, 1, 12, 0));
        return u;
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

    @Test
    void welcomeEmailWhenDisabledIsLoggedButNeverSent() {
        MailService svc = service(false);

        svc.sendWelcome(user("Diane Mukisa", "diane", "diane@example.com"));

        verify(mailSender, never()).send((MimeMessage) any());
    }

    @Test
    void welcomeEmailWhenEnabledSendsProfessionalHtml() throws Exception {
        MailService svc = service(true);
        MimeMessage captured = new MimeMessage(jakarta.mail.Session.getInstance(new java.util.Properties()));
        when(mailSender.createMimeMessage()).thenReturn(captured);

        svc.sendWelcome(user("Diane Mukisa", "diane", "diane@example.com"));

        verify(mailSender).send(captured);
        captured.saveChanges();
        String html = htmlOf(captured);
        assertThat(captured.getSubject()).contains("Welcome to ROAD.rw");
        assertThat(captured.getAllRecipients()[0].toString()).isEqualTo("diane@example.com");
        assertThat(captured.getContentType()).startsWith("multipart/");
        assertThat(html)
                .contains("ROAD.rw")
                .contains("Diane")
                .contains("diane")
                .contains("diane@example.com")
                .contains("Member since")
                .contains("https://road.rw/login");
    }

    @Test
    void userSuppliedValuesAreHtmlEscapedInWelcomeEmail() throws Exception {
        MailService svc = service(true);
        MimeMessage captured = new MimeMessage(jakarta.mail.Session.getInstance(new java.util.Properties()));
        when(mailSender.createMimeMessage()).thenReturn(captured);

        svc.sendWelcome(user("<script>alert('x')</script>", "x</td><td>bad", "user@example.com"));

        verify(mailSender).send(captured);
        captured.saveChanges();
        String html = htmlOf(captured);
        assertThat(html)
                .contains("&lt;script&gt;alert(&#39;x&#39;)&lt;/script&gt;")
                .doesNotContain("<script>alert('x')</script>");
    }

    @Test
    void plainTextWhenDisabledIsLoggedButNeverSent() {
        MailService svc = service(false);

        svc.send("admin@road.rw", "Subject", "Body");

        verify(mailSender, never()).send((SimpleMailMessage) any());
    }

    @Test
    void blankRecipientIsSkippedAndNeverSent() {
        MailService svc = service(true);

        svc.send("   ", "Subject", "Body");

        verify(mailSender, never()).send((SimpleMailMessage) any());
    }

    @Test
    void emailVerificationCodeMailContainsExpiryAndOtp() throws Exception {
        MailService svc = service(true);
        MimeMessage captured = new MimeMessage(jakarta.mail.Session.getInstance(new java.util.Properties()));
        when(mailSender.createMimeMessage()).thenReturn(captured);

        svc.sendEmailVerification("diane@example.com", "483920", "Diane",
                LocalDateTime.of(2026, 2, 2, 14, 30));

        verify(mailSender).send(captured);
        captured.saveChanges();
        String html = htmlOf(captured);
        assertThat(captured.getSubject()).contains("Verify your ROAD.rw email");
        assertThat(html)
                .contains("483&nbsp;&nbsp;920")
                .contains("This code expires 2 February 2026 at 14:30");
    }

    @Test
    void passwordResetMailContainsSingleUseCodeAndLink() throws Exception {
        MailService svc = service(true);
        MimeMessage captured = new MimeMessage(jakarta.mail.Session.getInstance(new java.util.Properties()));
        when(mailSender.createMimeMessage()).thenReturn(captured);

        svc.sendPasswordReset("diane@example.com", "483920", "Diane",
                LocalDateTime.of(2026, 2, 2, 14, 30));

        verify(mailSender).send(captured);
        captured.saveChanges();
        String html = htmlOf(captured);
        assertThat(captured.getSubject()).contains("Reset your ROAD.rw password");
        assertThat(html)
                .contains("483&nbsp;&nbsp;920")
                .contains("https://road.rw/reset-password?email=diane%40example.com&token=483920")
                .contains("Choose a new password");
    }

    @Test
    void notificationMailRendersBodyAndHeading() throws Exception {
        MailService svc = service(true);
        MimeMessage captured = new MimeMessage(jakarta.mail.Session.getInstance(new java.util.Properties()));
        when(mailSender.createMimeMessage()).thenReturn(captured);

        svc.sendNotification("diane@example.com", "Email verified",
                "Your ROAD.rw email has been verified",
                "<p>Welcome aboard.</p>");

        verify(mailSender).send(captured);
        captured.saveChanges();
        String html = htmlOf(captured);
        assertThat(captured.getSubject()).contains("Email verified");
        assertThat(html)
                .contains("Your ROAD.rw email has been verified")
                .contains("<p>Welcome aboard.</p>");
    }
}