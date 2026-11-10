package com.roadnet.service;

import com.roadnet.model.User;
import com.roadnet.model.enums.AccountType;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.scheduling.annotation.Async;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.time.format.DateTimeFormatter;
import java.util.Locale;

/**
 * Production mail service built on Spring Boot Mail + JavaMailSender.
 *
 * <p>Gmail SMTP (smtp.gmail.com:587) with STARTTLS is configured through Spring
 * properties. The Gmail App Password is supplied only via environment variables
 * ({@code MAIL_USERNAME}/{@code MAIL_PASSWORD}, legacy aliases
 * {@code SMTP_USERNAME}/{@code SMTP_PASSWORD}); it is never hardcoded here.
 *
 * <p>Delivery is opt-in via {@code roadnet.mail.enabled} ({@code MAIL_ENABLED}):
 * when disabled, messages are logged with a clear {@code [MAIL-DEV]} marker and
 * nothing leaves the server, so local development stays safe. Every failure is
 * caught and logged - callers (e.g. registration) are never broken by email
 * problems.
 */
@Service
public class MailService {

    private static final Logger log = LoggerFactory.getLogger(MailService.class);

    private static final DateTimeFormatter DATE_FORMAT =
            DateTimeFormatter.ofPattern("d MMMM yyyy", Locale.ENGLISH);
    private static final DateTimeFormatter TIME_FORMAT =
            DateTimeFormatter.ofPattern("HH:mm", Locale.ENGLISH);

    private final JavaMailSender mailSender;

    @Value("${roadnet.mail.enabled:false}")
    private boolean enabled;

    @Value("${roadnet.mail.from:${spring.mail.username:roadnet@localhost}}")
    private String from;

    @Value("${roadnet.mail.from-name:ROAD.rw}")
    private String fromName;

    @Value("${roadnet.app.frontend-url:http://localhost:5173}")
    private String frontendUrl;

    public MailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    /** Whether real delivery is enabled (vs. the [MAIL-DEV] log-only mode). */
    public boolean isEnabled() {
        return enabled;
    }

    /**
     * Plain-text mail (legacy signature, used by AdminAccountCreateService and
     * other internal callers).
     */
    @Async("mailExecutor")
    public void send(String to, String subject, String body) {
        sendPlainText(to, subject, body);
    }

    /**
     * Sends a simple text email. Never throws to the caller.
     */
    @Async("mailExecutor")
    public void sendPlainText(String to, String subject, String body) {
        if (!isSendable(to, subject)) {
            return;
        }
        if (!enabled) {
            log.info("[MAIL-DEV] would send plain text to={} subject='{}' body='{}'", to, subject, body);
            return;
        }
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(resolveFrom());
            message.setTo(to);
            message.setSubject(subject);
            message.setText(body);
            mailSender.send(message);
            log.info("[MAIL] sent plain text to={} subject='{}'", to, subject);
        } catch (MailException ex) {
            log.error("[MAIL] send failed (plain text) to={} subject='{}': {}", to, subject, ex.getMessage(), ex);
        } catch (RuntimeException ex) {
            log.error("[MAIL] send failed (plain text) to={} subject='{}': {}", to, subject, ex.getMessage(), ex);
        }
    }

    /**
     * Sends the ROAD.rw welcome email after successful registration. Never
     * throws to the caller.
     */
    @Async("mailExecutor")
    public void sendWelcome(User user) {
        if (user == null || !isSendable(user.getEmail(), null)) {
            log.warn("[MAIL] skipped welcome email: no valid user/recipient");
            return;
        }
        String subject = sanitizeHeader("Welcome to ROAD.rw"
                + (hasDisplayName(user) ? ", " + firstName(user.getDisplayName()) : "") + "!");
        String html = buildWelcomeHtml(user);
        if (!enabled) {
            log.info("[MAIL-DEV] would send welcome email to={} subject='{}' htmlChars={}", user.getEmail(), subject, html.length());
            return;
        }
        try {
            mailSender.send(buildMultipart(user.getEmail(), subject, html));
            log.info("[MAIL] sent welcome email to={} subject='{}'", user.getEmail(), subject);
        } catch (MessagingException | MailException | java.io.UnsupportedEncodingException ex) {
            log.error("[MAIL] send failed (welcome) to={} subject='{}': {}", user.getEmail(), subject, ex.getMessage(), ex);
        } catch (RuntimeException ex) {
            log.error("[MAIL] send failed (welcome) to={} subject='{}': {}", user.getEmail(), subject, ex.getMessage(), ex);
        }
    }

    /**
     * Sends the email-verification code. Never throws to the caller.
     */
    @Async("mailExecutor")
    public void sendEmailVerification(String to, String code, String name, java.time.LocalDateTime expiresAt) {
        if (!isSendable(to, "email-verification")) {
            return;
        }
        String safeName = escapeHtml(name == null || name.isBlank() ? "there" : name);
        String expires = expiresAt == null ? "30 minutes" : expiresAt.format(DATE_FORMAT) + " at "
                + expiresAt.format(TIME_FORMAT);
        String subject = sanitizeHeader("Verify your ROAD.rw email — " + safeName + "!");
        String html = shell(
                "Verify your email",
                "Your ROAD.rw verification code",
                "<p style=\"font-size:15px;line-height:1.6;color:#475569;margin:0;font-family:'DM Serif Display',Georgia,Cambria,serif;\">" +
                        "Hi " + safeName + ",<br/>we need to confirm this email address belongs to you.<br/>" +
                        "Enter the code below on the verification page to activate your account.</p>" +
                        otpCodeBlock(code) +
                        "<p style=\"font-size:13px;line-height:1.5;color:#64748b;margin:12px 0 0 0;font-family:'DM Serif Display',Georgia,Cambria,serif;\">" +
                        "This code expires " + expires + ". If you didn't create a ROAD.rw account, you can safely ignore this email.</p>");
        deliver(to, subject, html, "email-verification");
    }

    /**
     * Sends the password-reset one-time code (delivered to the user's inbox,
     * e.g. Gmail) plus a convenience reset link embedding that code. Never throws.
     */
    @Async("mailExecutor")
    public void sendPasswordReset(String to, String token, String name, java.time.LocalDateTime expiresAt) {
        if (!isSendable(to, "password-reset")) {
            return;
        }
        String safeName = escapeHtml(name == null || name.isBlank() ? "there" : name);
        String expires = expiresAt == null ? "30 minutes" : expiresAt.format(DATE_FORMAT) + " at "
                + expiresAt.format(TIME_FORMAT);
        String resetUrl = frontendUrl + "/reset-password?email=" + urlEncode(to) + "&token=" + urlEncode(token);
        String subject = sanitizeHeader("Reset your ROAD.rw password — code " + token);
        String html = shell(
                "Reset your password",
                "Your ROAD.rw password reset code",
                "<p style=\"font-size:15px;line-height:1.6;color:#475569;margin:0;font-family:'DM Serif Display',Georgia,Cambria,serif;\">" +
                        "Hi " + safeName + ",<br/>use the code below on the reset page to choose a new password. " +
                        "It is single-use and expires " + expires + ".</p>" +
                        otpCodeBlock(token) +
                        "<p style=\"font-size:13px;line-height:1.5;color:#64748b;margin:6px 0 0 0;font-family:'DM Serif Display',Georgia,Cambria,serif;\">" +
                        "Or click the button below and the code will already be filled in for you:</p>" +
                        "<div style=\"text-align:center;margin:18px 0;\">" +
                        "<a href=\"" + resetUrl + "\" style=\"display:inline-block;background-color:#f97316;color:#ffffff;text-decoration:none;font-size:15px;font-weight:bold;padding:14px 36px;border-radius:999px;font-family:'DM Serif Display',Georgia,Cambria,serif;\">" +
                        "Choose a new password</a></div>" +
                        "<p style=\"font-size:13px;line-height:1.5;color:#64748b;margin:0;font-family:'DM Serif Display',Georgia,Cambria,serif;\">" +
                        "If the button doesn't work, copy this link into your browser:<br/>" +
                        "<a href=\"" + resetUrl + "\" style=\"color:#f97316;word-break:break-all;\">" + resetUrl + "</a></p>" +
                        "<p style=\"font-size:13px;line-height:1.5;color:#64748b;margin:12px 0 0 0;font-family:'DM Serif Display',Georgia,Cambria,serif;\">" +
                        "If you didn't request a password reset, you can safely ignore this email — your password won't change.</p>");
        deliver(to, subject, html, "password-reset");
    }

    /**
     * Sends a reusable notification email (professional shell). Never throws.
     */
    @Async("mailExecutor")
    public void sendNotification(String to, String title, String lead, String bodyHtml) {
        if (!isSendable(to, title)) {
            return;
        }
        String subject = sanitizeHeader(title);
        String html = shell("Notification", escapeHtml(lead),
                bodyHtml == null ? "" : bodyHtml);
        deliver(to, subject, html, "notification");
    }

    /**
     * Sends a fixed test code ("123456") over real Gmail SMTP, bypassing the
     * database so you can verify the mail configuration instantly. Synchronous
     * so a success/failure result can be returned immediately.
     *
     * @return a human-readable status string ("sent" on success)
     * @throws MessagingException / MailException when the SMTP attempt fails
     */
    public String sendTestCode(String to) throws MessagingException, java.io.UnsupportedEncodingException {
        if (to == null || to.isBlank()) {
            throw new IllegalArgumentException("No recipient email provided");
        }
        if (!enabled) {
            String msg = "Mail delivery is disabled (MAIL_ENABLED=false). Set MAIL_ENABLED=true and configure MAIL_USERNAME/MAIL_PASSWORD to test Gmail SMTP.";
            log.info("[MAIL-DEV] {}", msg);
            return "disabled";
        }
        String code = "123456";
        String subject = sanitizeHeader("ROAD.rw SMTP test — your test code is " + code);
        String html = shell(
                "SMTP test",
                "Gmail SMTP is working!",
                "<p style=\"font-size:15px;line-height:1.6;color:#475569;margin:0;font-family:'DM Serif Display',Georgia,Cambria,serif;\">" +
                        "This is a test message sent straight to the SMTP server. The verification code below is a dummy value for testing your connection:</p>" +
                        otpCodeBlock(code) +
                        "<p style=\"font-size:13px;line-height:1.5;color:#64748b;margin:12px 0 0 0;font-family:'DM Serif Display',Georgia,Cambria,serif;\">" +
                        "This email was not tied to any account and required no database write.</p>");
        mailSender.send(buildMultipart(to, subject, html));
        log.info("[MAIL] sent SMTP test to={} code=123456", to);
        return "sent";
    }

    /** Shared delivery path honoring {@code roadnet.mail.enabled}. */
    private void deliver(String to, String subject, String html, String kind) {
        if (!enabled) {
            log.info("[MAIL-DEV] would send {} email to={} subject='{}' htmlChars={}", kind, to, subject, html.length());
            return;
        }
        try {
            mailSender.send(buildMultipart(to, subject, html));
            log.info("[MAIL] sent {} email to={} subject='{}'", kind, to, subject);
        } catch (MessagingException | MailException | java.io.UnsupportedEncodingException ex) {
            log.error("[MAIL] send failed ({}) to={} subject='{}': {}", kind, to, subject, ex.getMessage(), ex);
        } catch (RuntimeException ex) {
            log.error("[MAIL] send failed ({}) to={} subject='{}': {}", kind, to, subject, ex.getMessage(), ex);
        }
    }

    /**
     * Builds a multipart HTML message with the Phase 1 brand mark embedded as an
     * inline CID image, so every email is branded even in clients (e.g. Gmail)
     * that block external images. Falls back to text-only if the asset is absent.
     */
    private MimeMessage buildMultipart(String to, String subject, String html)
            throws MessagingException, java.io.UnsupportedEncodingException {
        MimeMessage message = mailSender.createMimeMessage();
        MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
        helper.setFrom(resolveFrom(), fromName);
        helper.setTo(to);
        helper.setSubject(subject);
        helper.setText(html, true);
        try {
            ClassPathResource logo = new ClassPathResource("email/roadnet-logo.png");
            if (logo.exists()) {
                helper.addInline("roadnet-logo", logo, "image/png");
            }
        } catch (RuntimeException ex) {
            log.warn("[MAIL] inline brand logo unavailable: {}", ex.getMessage());
        }
        return message;
    }

    private String otpCodeBlock(String code) {
        java.util.List<String> groups = java.util.Arrays.asList(code.split("(?<=\\G.{3})"));
        String spaced = String.join("&nbsp;&nbsp;", groups);
        return "<div style=\"text-align:center;margin:22px 0 6px 0;\">" +
                "<span style=\"display:inline-block;background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:14px 28px;font-size:26px;font-weight:bold;letter-spacing:6px;color:#0b1220;font-family:'DM Serif Display',Georgia,Cambria,serif;\">" +
                spaced + "</span></div>";
    }

    /** Professional responsive shell shared by all outbound emails. */
    private String shell(String eyebrow, String heading, String bodyHtml) {
        return "<!DOCTYPE html>" +
                "<html lang=\"en\">" +
                "<head><meta charset=\"UTF-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">" +
                "<title>" + escapeHtml(heading) + "</title></head>" +
                "<body style=\"margin:0;padding:0;background-color:#f3f4f6;font-family:'DM Serif Display',Georgia,Cambria,serif;\">" +
                "<table role=\"presentation\" width=\"100%\" cellspacing=\"0\" cellpadding=\"0\" style=\"background-color:#f3f4f6;padding:32px 12px;\">" +
                "<tr><td align=\"center\">" +
                "<table role=\"presentation\" width=\"600\" cellspacing=\"0\" cellpadding=\"0\" style=\"max-width:600px;width:100%;background-color:#ffffff;border-radius:14px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,0.08);\">" +
                "<tr><td style=\"background-color:#0b1220;padding:32px 40px;text-align:center;\">" +
                "<img src=\"cid:roadnet-logo\" width=\"56\" height=\"56\" alt=\"ROAD.rw\" style=\"display:block;margin:0 auto 12px auto;border-radius:14px;\" />" +
                "<div style=\"font-size:28px;font-weight:bold;color:#fbbf24;letter-spacing:3px;font-family:'DM Serif Display',Georgia,Cambria,serif;\">ROAD<span style=\"color:#ffffff;\">.NET</span></div>" +
                "<div style=\"color:#94a3b8;font-size:11px;letter-spacing:4px;text-transform:uppercase;margin-top:6px;font-family:'DM Serif Display',Georgia,Cambria,serif;\">Human Connection Platform</div>" +
                "</td></tr>" +
                "<tr><td style=\"padding:40px 40px 8px 40px;text-align:center;\">" +
                "<div style=\"font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#f97316;font-weight:bold;font-family:'DM Serif Display',Georgia,Cambria,serif;\">" + escapeHtml(eyebrow) + "</div>" +
                "<h1 style=\"font-size:24px;line-height:1.3;color:#0b1220;margin:12px 0 8px 0;font-family:'DM Serif Display',Georgia,Cambria,serif;\">" + heading + "</h1>" +
                "</td></tr>" +
                "<tr><td style=\"padding:16px 40px 32px 40px;\">" + bodyHtml + "</td></tr>" +
                "<tr><td style=\"background-color:#0b1220;padding:24px 40px;text-align:center;\">" +
                "<div style=\"color:#e2e8f0;font-size:13px;font-family:'DM Serif Display',Georgia,Cambria,serif;\">Stay safe: never share your password or verification codes with anyone.</div>" +
                "<div style=\"color:#64748b;font-size:12px;margin-top:8px;font-family:'DM Serif Display',Georgia,Cambria,serif;\">&copy; ROAD.rw &middot; You're receiving this because it was requested from your account.</div>" +
                "</td></tr>" +
                "</table></td></tr></table></body></html>";
    }

    private String urlEncode(String value) {
        try {
            return java.net.URLEncoder.encode(value, java.nio.charset.StandardCharsets.UTF_8);
        } catch (Exception e) {
            return value;
        }
    }

    private boolean isSendable(String to, String subject) {
        if (to == null || to.isBlank()) {
            log.warn("[MAIL] skipped '{}': no recipient", subject == null ? "" : subject);
            return false;
        }
        return true;
    }

    private boolean hasDisplayName(User user) {
        return user.getDisplayName() != null && !user.getDisplayName().isBlank();
    }

    private String resolveFrom() {
        return (from == null || from.isBlank()) ? "roadnet@localhost" : from;
    }

    /**
     * Builds the professional, responsive HTML welcome email. All user-supplied
     * values are HTML-escaped before embedding to prevent email-header/content
     * injection.
     */
    private String buildWelcomeHtml(User user) {
        String name = escapeHtml(firstName(user.getDisplayName() != null && !user.getDisplayName().isBlank()
                ? user.getDisplayName()
                : user.getUsername()));
        String username = user.getUsername();
        String email = user.getEmail();
        String accountType = accountTypeLabel(user.getAccountType());
        String joinedOn = user.getCreatedAt() == null ? "today" : user.getCreatedAt().format(DATE_FORMAT);
        String loginUrl = frontendUrl + "/login";
        String setupUrl = frontendUrl + "/setup";

        return "<!DOCTYPE html>" +
                "<html lang=\"en\">" +
                "<head><meta charset=\"UTF-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">" +
                "<title>Welcome to ROAD.rw</title></head>" +
                "<body style=\"margin:0;padding:0;background-color:#f3f4f6;font-family:'DM Serif Display',Georgia,Cambria,serif;\">" +
                "<table role=\"presentation\" width=\"100%\" cellspacing=\"0\" cellpadding=\"0\" style=\"background-color:#f3f4f6;padding:32px 12px;\">" +
                "<tr><td align=\"center\">" +
                "<table role=\"presentation\" width=\"600\" cellspacing=\"0\" cellpadding=\"0\" style=\"max-width:600px;width:100%;background-color:#ffffff;border-radius:14px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,0.08);\">" +
                "<tr><td style=\"background-color:#0b1220;padding:32px 40px;text-align:center;\">" +
                "<img src=\"cid:roadnet-logo\" width=\"56\" height=\"56\" alt=\"ROAD.rw\" style=\"display:block;margin:0 auto 12px auto;border-radius:14px;\" />" +
                "<div style=\"font-size:28px;font-weight:bold;color:#fbbf24;letter-spacing:3px;font-family:'DM Serif Display',Georgia,Cambria,serif;\">ROAD<span style=\"color:#ffffff;\">.NET</span></div>" +
                "<div style=\"color:#94a3b8;font-size:11px;letter-spacing:4px;text-transform:uppercase;margin-top:6px;font-family:'DM Serif Display',Georgia,Cambria,serif;\">Human Connection Platform</div>" +
                "</td></tr>" +
                "<tr><td style=\"padding:40px 40px 8px 40px;text-align:center;\">" +
                "<div style=\"font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#f97316;font-weight:bold;font-family:'DM Serif Display',Georgia,Cambria,serif;\">You're on board</div>" +
                "<h1 style=\"font-size:26px;line-height:1.3;color:#0b1220;margin:12px 0 8px 0;font-family:'DM Serif Display',Georgia,Cambria,serif;\">Welcome to ROAD.rw, " + name + "!</h1>" +
                "<p style=\"font-size:15px;line-height:1.6;color:#475569;margin:0;font-family:'DM Serif Display',Georgia,Cambria,serif;\">" +
                "Your ROAD.rw account was created successfully. You are now part of a community built on&nbsp;trust, respect and real human connection.</p>" +
                "</td></tr>" +
                "<tr><td style=\"padding:20px 40px;\">" +
                "<table role=\"presentation\" width=\"100%\" cellspacing=\"0\" cellpadding=\"0\" style=\"background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;\">" +
                "<tr><td style=\"padding:18px 24px;font-size:13px;color:#0b1220;font-family:'DM Serif Display',Georgia,Cambria,serif;\"><strong>Account summary</strong>" + accountTable(username, email, accountType, joinedOn) + "</td></tr>" +
                "</table>" +
                "</td></tr>" +
                "<tr><td style=\"padding:8px 40px 24px 40px;text-align:center;\">" +
                "<a href=\"" + loginUrl + "\" style=\"display:inline-block;background-color:#f97316;color:#ffffff;text-decoration:none;font-size:15px;font-weight:bold;padding:14px 36px;border-radius:999px;font-family:'DM Serif Display',Georgia,Cambria,serif;\">Get started on ROAD.rw</a>" +
                "<p style=\"font-size:13px;line-height:1.5;color:#64748b;margin:14px 0 0 0;font-family:'DM Serif Display',Georgia,Cambria,serif;\">" +
                "Tip: complete your profile at <a href=\"" + setupUrl + "\" style=\"color:#f97316;\">" + setupUrl + "</a> so people can find you.</p>" +
                "</td></tr>" +
                "<tr><td style=\"background-color:#0b1220;padding:24px 40px;text-align:center;\">" +
                "<div style=\"color:#e2e8f0;font-size:13px;font-family:'DM Serif Display',Georgia,Cambria,serif;\">Stay safe: never share your password or payment details with anyone.</div>" +
                "<div style=\"color:#64748b;font-size:12px;margin-top:8px;font-family:'DM Serif Display',Georgia,Cambria,serif;\">&copy; ROAD.rw &middot; You're receiving this because you created an account.</div>" +
                "</td></tr>" +
                "</table>" +
                "</td></tr>" +
                "</table>" +
                "</body></html>";
    }

    private String accountTable(String username, String email, String accountType, String joinedOn) {
        return "<table role=\"presentation\" width=\"100%\" cellspacing=\"0\" cellpadding=\"0\" style=\"margin-top:6px;font-family:'DM Serif Display',Georgia,Cambria,serif;\">" +
                row("Username", username) +
                row("Email", email) +
                row("Account type", accountType) +
                row("Member since", joinedOn) +
                "</table>";
    }

    private String row(String label, String value) {
        return "<tr>" +
                "<td style=\"padding:6px 0;color:#64748b;font-size:13px;\">" + label + "</td>" +
                "<td style=\"padding:6px 0;color:#0b1220;font-size:13px;font-weight:bold;text-align:right;\">" + escapeHtml(value) + "</td>" +
                "</tr>";
    }

    private String accountTypeLabel(AccountType type) {
        return type == null ? "Individual" : switch (type) {
            case PROVIDER -> "Provider";
            case ORGANISATION_AGENCY -> "Organisation";
            default -> "Individual";
        };
    }

    private String firstName(String displayName) {
        int space = displayName.indexOf(' ');
        return space > 1 ? displayName.substring(0, space) : displayName;
    }

    private String escapeHtml(String value) {
        if (value == null) {
            return "";
        }
        return value.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }

    private String sanitizeHeader(String value) {
        if (value == null || value.isBlank()) {
            return "Welcome to ROAD.rw";
        }
        return value.replaceAll("[\\r\\n\\t\\u0000]", " ").trim();
    }
}