package com.roadnet.controller;

import com.roadnet.dto.AuthResponse;
import com.roadnet.dto.ChangePasswordRequest;
import com.roadnet.dto.EmailVerificationRequest;
import com.roadnet.dto.EmailVerificationSendRequest;
import com.roadnet.dto.ForgotPasswordRequest;
import com.roadnet.dto.LoginRequest;
import com.roadnet.dto.PartnerApplyRequest;
import com.roadnet.dto.PhoneVerificationRequest;
import com.roadnet.dto.PhoneVerificationSendRequest;
import com.roadnet.dto.RegisterRequest;
import com.roadnet.dto.ResetPasswordRequest;
import com.roadnet.dto.UserVerificationStatusResponse;
import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.repository.UserRepository;
import com.roadnet.security.CurrentUser;
import com.roadnet.security.JwtService;
import com.roadnet.service.AuthService;
import com.roadnet.service.MailService;
import com.roadnet.service.UserService;
import com.roadnet.service.trust.AccountTrustService;
import com.roadnet.service.trust.RateLimiterService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final AccountTrustService accountTrustService;
    private final RateLimiterService rateLimiter;
    private final MailService mailService;
    private final JwtService jwtService;
    private final UserService userService;
    private final UserRepository userRepository;

    /**
     * The SMTP quick-test endpoint can send an arbitrary email to any address
     * without authentication. It must never be reachable in production, so it is
     * opt-in and disabled by default.
     */
    @Value("${roadnet.auth.send-test-enabled:false}")
    private boolean sendTestEnabled;

public AuthController(AuthService authService,
                      AccountTrustService accountTrustService,
                      RateLimiterService rateLimiter,
                      MailService mailService,
                      JwtService jwtService,
                      UserService userService,
                      UserRepository userRepository) {
        this.authService = authService;
        this.accountTrustService = accountTrustService;
        this.rateLimiter = rateLimiter;
        this.mailService = mailService;
        this.jwtService = jwtService;
        this.userService = userService;
        this.userRepository = userRepository;
    }

    /**
     * Temporary SMTP quick test: sends a dummy code ("123456") to the given
     * email straight over Gmail SMTP, skipping the database entirely, so the
     * mail configuration can be verified instantly.
     */
    @GetMapping("/send-test")
    public ResponseEntity<Map<String, Object>> sendTest(@RequestParam("email") String email) {
        if (!sendTestEnabled) {
            // Disabled by default: hide the endpoint entirely rather than revealing
            // that an unauthenticated mail-send hook exists here.
            return ResponseEntity.notFound().build();
        }
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("code", "123456");
        try {
            String result = mailService.sendTestCode(email);
            boolean sent = "sent".equals(result);
            body.put("sent", sent);
            body.put("message", sent
                    ? "Test code 123456 sent successfully to " + email
                    : result + " — no email was sent. See server log for details.");
            return ResponseEntity.ok(body);
        } catch (Exception ex) {
            body.put("sent", false);
            body.put("message", "Failed to send test email to " + email + ": " + ex.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(body);
        }
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request,
                                                 HttpServletRequest http) {
        enforce("register", http.getRemoteAddr() + ":" + request.getEmail(), "Too many registration attempts. Try again later.");
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
    }

    @PostMapping("/partner-apply")
    public ResponseEntity<AuthResponse> partnerApply(@Valid @RequestBody PartnerApplyRequest request,
                                                     HttpServletRequest http) {
        enforce("partner-apply", http.getRemoteAddr() + ":" + request.getEmail(),
                "Too many partner applications. Try again later.");
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.partnerApply(request));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request,
                                              HttpServletRequest http) {
        enforce("login", http.getRemoteAddr() + ":" + request.getIdentifier(),
                "Too many login attempts. Try again later.");
        return ResponseEntity.ok(authService.login(request));
    }

    /**
     * Authenticated password change. Discharges the forced change that a
     * temporary password triggers, so it is reachable with nothing but a valid
     * session — the recipient of a Road Manager's emailed credentials has no
     * reset token and may not be able to receive mail yet.
     *
     * <p>Returns a fresh JWT on purpose. Changing the password invalidates every
     * other session by bumping {@code tokenVersion}, and the JWT filter rejects
     * tokens whose version is stale — which includes the one used to make this
     * very request. Without a replacement token the user would be logged out of
     * the session they just authenticated, on the first screen after the forced
     * change.
     */
    @PostMapping("/change-password")
    public ResponseEntity<Map<String, Object>> changePassword(
            @Valid @RequestBody ChangePasswordRequest request, HttpServletRequest http) {
        User me = CurrentUser.get();
        if (me == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        // Rate limited on the account, not the IP: the goal is to stop a stolen
        // session brute-forcing the current password, which a shared NAT limit
        // would not catch.
        enforce("change-password:" + me.getId(),
                http.getRemoteAddr() + ":" + me.getId(),
                "Too many attempts. Try again later.");
        accountTrustService.changePassword(me.getId(), request.getCurrentPassword(),
                request.getNewPassword(), request.getConfirmPassword(), http.getRemoteAddr());

        // Re-read so the response carries the persisted flag/tokenVersion rather
        // than the entity as it was before the update.
        User updated = userService.loadUserById(me.getId());
        if (updated == null) {
            throw new ApiException("Account not found", HttpStatus.NOT_FOUND);
        }

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("status", "ok");
        body.put("mustChangePassword", updated.isMustChangePassword());
        body.put("message", "Your password has been changed.");
        body.put("token", jwtService.generateToken(updated));
        return ResponseEntity.ok(body);
    }

    @GetMapping("/check-username")
    public ResponseEntity<Map<String, Object>> checkUsername(@RequestParam String username) {
        return ResponseEntity.ok(Map.of("available", !authService.usernameExists(username.trim())));
    }

    @GetMapping("/check-email")
    public ResponseEntity<Map<String, Object>> checkEmail(@RequestParam String email) {
        return ResponseEntity.ok(Map.of("available", !authService.emailExists(email.trim())));
    }

    // ------------------------------------------------------------ trust flows

    @PostMapping("/forgot-password")
    public ResponseEntity<Map<String, Object>> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request,
                                                              HttpServletRequest http) {
        enforce("forgot", http.getRemoteAddr() + ":" + request.getEmail(),
                "Too many reset requests. Try again later.");
        return ResponseEntity.ok(accountTrustService.forgotPassword(request.getEmail(), http.getRemoteAddr()));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<Map<String, String>> resetPassword(@Valid @RequestBody ResetPasswordRequest request,
                                                             HttpServletRequest http) {
        enforce("reset", http.getRemoteAddr() + ":" + request.getEmail(),
                "Too many reset attempts. Try again later.");
        accountTrustService.resetPassword(request.getEmail(), request.getToken(),
                request.getNewPassword(), request.getConfirmPassword(), http.getRemoteAddr());
        return ResponseEntity.ok(Map.of("status", "ok", "message", "Your password has been updated. You can now sign in."));
    }

    @PostMapping("/verify-email/send")
    public ResponseEntity<Map<String, Object>> sendEmailVerification(@Valid @RequestBody EmailVerificationSendRequest request,
                                                                     HttpServletRequest http) {
        enforce("email-send", http.getRemoteAddr() + ":" + request.getEmail(),
                "Too many verification-code requests. Try again later.");
        return ResponseEntity.ok(accountTrustService.sendEmailVerification(request.getEmail(), http.getRemoteAddr()));
    }

    /**
     * Ends the session for real.
     *
     * <p>Deleting the JWT from localStorage only signs the member out of the tab
     * that clicked. Because the JWT is stateless, that same token kept working
     * against the API until it expired — and every other tab, portal and device
     * stayed signed in. Bumping token_version invalidates every token issued
     * before this call at once, so one Log out ends the session in all four
     * portals, which is what the member expects.
     *
     * <p>Deliberately idempotent and never fails the caller: if the token is
     * already expired or absent the member is signed out either way.
     */
    @PostMapping("/logout")
    public ResponseEntity<Map<String, Object>> logout() {
        User me = CurrentUser.get();
        if (me != null) {
            me.revokeSessions();
            userRepository.save(me);
        }
        return ResponseEntity.ok(Map.of("loggedOut", true));
    }

    @PostMapping("/verify-email")
    public ResponseEntity<AuthResponse> verifyEmail(@Valid @RequestBody EmailVerificationRequest request,
                                                    HttpServletRequest http) {
        enforce("email-verify", http.getRemoteAddr() + ":" + request.getEmail(),
                "Too many verification attempts. Try again later.");
        return ResponseEntity.ok(accountTrustService.verifyEmail(request.getEmail(), request.getCode(), http.getRemoteAddr()));
    }

    @PostMapping("/verify-phone/send")
    public ResponseEntity<Map<String, Object>> sendPhoneVerification(@Valid @RequestBody PhoneVerificationSendRequest request,
                                                                     HttpServletRequest http) {
        Long userId = currentUserId();
        enforce("phone-send", http.getRemoteAddr() + ":" + userId + ":" + request.getPhone(),
                "Too many verification-code requests. Try again later.");
        return ResponseEntity.ok(accountTrustService.sendPhoneVerification(userId, request.getPhone(), http.getRemoteAddr()));
    }

    @PostMapping("/verify-phone")
    public ResponseEntity<UserVerificationStatusResponse> verifyPhone(@Valid @RequestBody PhoneVerificationRequest request,
                                                                      HttpServletRequest http) {
        Long userId = currentUserId();
        enforce("phone-verify", http.getRemoteAddr() + ":" + userId + ":" + request.getPhone(),
                "Too many verification attempts. Try again later.");
        return ResponseEntity.ok(accountTrustService.verifyPhone(userId, request.getPhone(), request.getCode(), http.getRemoteAddr()));
    }

    /** Authenticated status of the caller's verified channels. */
    @GetMapping("/verification/status")
    public ResponseEntity<UserVerificationStatusResponse> verificationStatus() {
        return ResponseEntity.ok(accountTrustService.status(currentUserId()));
    }

    private void enforce(String action, String key, String message) {
        if (!rateLimiter.tryConsume(key, action)) {
            throw new com.roadnet.exception.ApiException(message, HttpStatus.TOO_MANY_REQUESTS);
        }
    }

    private Long currentUserId() {
        com.roadnet.model.User user = com.roadnet.security.CurrentUser.get();
        if (user == null) {
            throw new com.roadnet.exception.ApiException("Authentication is required", HttpStatus.UNAUTHORIZED);
        }
        return user.getId();
    }
}
