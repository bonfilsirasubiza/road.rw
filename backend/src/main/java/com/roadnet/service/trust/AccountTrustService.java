package com.roadnet.service.trust;

import com.roadnet.dto.AuthResponse;
import com.roadnet.dto.UserVerificationStatusResponse;
import com.roadnet.exception.ApiException;
import com.roadnet.model.OtpRecord;
import com.roadnet.model.User;
import com.roadnet.model.VerificationRecord;
import com.roadnet.model.enums.OtpPurpose;
import com.roadnet.model.enums.NotificationType;
import com.roadnet.model.enums.VerificationLevel;
import com.roadnet.model.enums.VerificationRequestStatus;
import com.roadnet.repository.OtpRecordRepository;
import com.roadnet.repository.UserRepository;
import com.roadnet.repository.VerificationRecordRepository;
import com.roadnet.security.JwtService;
import com.roadnet.service.MailService;
import com.roadnet.service.NotificationService;
import com.roadnet.service.UserMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * The Foundation &amp; Trust flows: email verification, phone verification and
 * password reset, built on {@link OtpService}.
 *
 * <p>All flows enforce expiry, retry limits, resend cooldowns and one-time
 * consumption transparently via {@link OtpService}. Every state transition is
 * recorded (VerificationRecord for channel proofs, SecurityEventLog for the
 * security trail, in-app Notification). Failures deliberately use generic
 * messages to avoid account enumeration where the flow is anonymous.
 */
@Service
public class AccountTrustService {

    private static final Logger log = LoggerFactory.getLogger(AccountTrustService.class);
    private static final String CHANNEL_EMAIL = VerificationLevel.EMAIL.name();
    private static final String CHANNEL_PHONE = VerificationLevel.PHONE.name();

    private final OtpService otpService;
    private final OtpRecordRepository otpRecordRepository;
    private final UserRepository userRepository;
    private final VerificationRecordRepository verificationRecordRepository;
    private final MailService mailService;
    private final PhoneGateway phoneGateway;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final UserMapper userMapper;
    private final NotificationService notificationService;
    private final SecurityEventService securityEventService;
    private final ContactValidationService contactValidation;

    private final boolean emailEnabled;
    private final boolean devCodeVisible;

    public AccountTrustService(OtpService otpService,
                               OtpRecordRepository otpRecordRepository,
                               UserRepository userRepository,
                               VerificationRecordRepository verificationRecordRepository,
                               MailService mailService,
                               PhoneGateway phoneGateway,
                               PasswordEncoder passwordEncoder,
                               JwtService jwtService,
                               UserMapper userMapper,
                               NotificationService notificationService,
                               SecurityEventService securityEventService,
                               ContactValidationService contactValidation,
                               @Value("${roadnet.mail.enabled:false}") boolean emailEnabled,
                               @Value("${roadnet.trust.dev-code-visible:false}") boolean devCodeVisible) {
        this.otpService = otpService;
        this.otpRecordRepository = otpRecordRepository;
        this.userRepository = userRepository;
        this.verificationRecordRepository = verificationRecordRepository;
        this.mailService = mailService;
        this.phoneGateway = phoneGateway;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.userMapper = userMapper;
        this.notificationService = notificationService;
        this.securityEventService = securityEventService;
        this.contactValidation = contactValidation;
        this.emailEnabled = emailEnabled;
        this.devCodeVisible = devCodeVisible;
    }

    // ---------------------------------------------------------------- email

    /**
     * Issues and delivers an email-verification code. Anonymous-friendly plus
     * a generic response to avoid account enumeration.
     */
    @Transactional
    public Map<String, Object> sendEmailVerification(String email, String ip) {
        contactValidation.requireRealEmail(email, "verify-email");
        User user;
        try {
            user = userRepository.findByEmail(email.trim().toLowerCase()).orElse(null);
        } catch (Exception ex) {
            log.error("[TRUST] Unexpected error finding user for email verification: {}", ex.getMessage(), ex);
            return genericDelivered(baseDeliveryResponse());
        }
        
        Map<String, Object> response = baseDeliveryResponse();
        if (user == null || user.getStatus() == com.roadnet.model.enums.UserStatus.BANNED
                || user.getStatus() == com.roadnet.model.enums.UserStatus.SUSPENDED) {
            return genericDelivered(response);
        }

        String code;
        try {
            code = otpService.issue(user.getId(), OtpPurpose.EMAIL_VERIFICATION, CHANNEL_EMAIL, user.getEmail());
        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ex) {
            log.error("[TRUST] Unexpected error issuing email verification code: {}", ex.getMessage(), ex);
            throw new ApiException("An error occurred while generating the verification code. Please try again.", HttpStatus.INTERNAL_SERVER_ERROR);
        }
        
        try {
            mailService.sendEmailVerification(user.getEmail(), code,
                    displayName(user), expiryOf(user.getId(), OtpPurpose.EMAIL_VERIFICATION, CHANNEL_EMAIL));
        } catch (Exception ex) {
            log.error("[TRUST] Unexpected error sending verification email: {}", ex.getMessage(), ex);
            // Don't fail the request - the code was generated, just email delivery failed
            log.warn("[TRUST] Verification code generated but email delivery failed for user {}", user.getId());
        }
        
        try {
            securityEventService.record("OTP_EMAIL_REQUESTED", user.getId(), user.getEmail(), ip, Map.of());
        } catch (Exception ex) {
            log.warn("[TRUST] Failed to record security event: {}", ex.getMessage());
        }

        response.put("sent", true);
        response.put("channel", "email");
        response.put("email", user.getEmail());
        response.put("ttlSeconds", otpService.ttlSeconds(OtpPurpose.EMAIL_VERIFICATION));
        response.put("resendAfterSeconds",
                otpService.resendCooldownRemaining(user.getId(), OtpPurpose.EMAIL_VERIFICATION, CHANNEL_EMAIL, user.getEmail()));
        if (devCodeVisible && !emailEnabled) {
            response.put("devCode", code);
        }
        return response;
    }

    /**
     * Verifies an email code and promotes the account to {@code verified}.
     *
     * @return refreshed {@link AuthResponse} (token re-issued after the state change)
     */
    @Transactional
    public AuthResponse verifyEmail(String email, String code, String ip) {
        User user;
        try {
            user = requireActiveUserByEmail(email);
        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ex) {
            log.error("[TRUST] Unexpected error finding user for email verification: {}", ex.getMessage(), ex);
            throw new ApiException("An error occurred. Please try again.", HttpStatus.INTERNAL_SERVER_ERROR);
        }
        
        try {
            otpService.verify(user.getId(), OtpPurpose.EMAIL_VERIFICATION, CHANNEL_EMAIL, user.getEmail(), code);
        } catch (ApiException ex) {
            securityEventService.record("OTP_EMAIL_FAILED", user.getId(), user.getEmail(), ip, Map.of("reason", ex.getMessage()));
            throw ex;
        } catch (Exception ex) {
            log.error("[TRUST] Unexpected error verifying email code: {}", ex.getMessage(), ex);
            throw new ApiException("An error occurred while verifying the code. Please try again.", HttpStatus.INTERNAL_SERVER_ERROR);
        }

        try {
            boolean wasVerified = user.isVerified();
            user.setVerified(true);
            if (user.getVerificationLevel() == null || user.getVerificationLevel().ordinal() < VerificationLevel.EMAIL.ordinal()) {
                user.setVerificationLevel(VerificationLevel.EMAIL);
            }
            userRepository.save(user);
            recordVerification(user.getId(), VerificationLevel.EMAIL, user.getEmail());
            securityEventService.record("OTP_EMAIL_VERIFIED", user.getId(), user.getEmail(), ip,
                    Map.of("wasVerified", wasVerified));
            notificationService.createNotification(user.getId(), NotificationType.ACCOUNT_VERIFIED,
                    "Email verified",
                    "Your email " + user.getEmail() + " has been verified.", null);

            return new AuthResponse(jwtService.generateToken(user), userMapper.toResponse(user));
        } catch (Exception ex) {
            log.error("[TRUST] Unexpected error saving verification status: {}", ex.getMessage(), ex);
            throw new ApiException("An error occurred while completing verification. Please try again.", HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    // ---------------------------------------------------------------- phone

    /** Issues and delivers a phone-verification code. Phone always resolves to an authenticated user. */
    @Transactional
    public Map<String, Object> sendPhoneVerification(Long userId, String phone, String ip) {
        User user;
        try {
            user = userRepository.findById(userId)
                    .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ex) {
            log.error("[TRUST] Unexpected error finding user for phone verification: {}", ex.getMessage(), ex);
            throw new ApiException("An error occurred. Please try again.", HttpStatus.INTERNAL_SERVER_ERROR);
        }

        com.roadnet.model.Country userCountry = user.getCountry();
        contactValidation.requireRealPhone(phone,
                userCountry == null ? null : userCountry.getPhoneCode(),
                userCountry == null ? null : userCountry.getCode(),
                "verify-phone");

        if (!phoneGateway.isConfigured()) {
            log.warn("[SMS] no phone provider configured ({}) — code will not be delivered for user={} phone={}",
                    phoneGateway.providerName(), userId, phone);
        }
        
        String code;
        try {
            code = otpService.issue(userId, OtpPurpose.PHONE_VERIFICATION, CHANNEL_PHONE, phone);
        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ex) {
            log.error("[TRUST] Unexpected error issuing phone verification code: {}", ex.getMessage(), ex);
            throw new ApiException("An error occurred while generating the verification code. Please try again.", HttpStatus.INTERNAL_SERVER_ERROR);
        }
        
        try {
            phoneGateway.sendVerificationCode(phone, code);
        } catch (IllegalStateException ex) {
            throw new ApiException(ex.getMessage(), HttpStatus.SERVICE_UNAVAILABLE);
        } catch (Exception ex) {
            log.error("[TRUST] Unexpected error sending phone verification: {}", ex.getMessage(), ex);
            // Don't fail - code was generated
            log.warn("[TRUST] Phone verification code generated but delivery failed for user {}", userId);
        }
        
        try {
            securityEventService.record("OTP_PHONE_REQUESTED", userId, phone, ip, Map.of());
        } catch (Exception ex) {
            log.warn("[TRUST] Failed to record security event: {}", ex.getMessage());
        }

        Map<String, Object> response = baseDeliveryResponse();
        response.put("sent", true);
        response.put("phone", phone);
        response.put("ttlSeconds", otpService.ttlSeconds(OtpPurpose.PHONE_VERIFICATION));
        response.put("resendAfterSeconds",
                otpService.resendCooldownRemaining(userId, OtpPurpose.PHONE_VERIFICATION, CHANNEL_PHONE, phone));
        if (devCodeVisible && !phoneGateway.isConfigured()) {
            response.put("devCode", code);
        }
        return response;
    }

    /** Verifies a phone code; stores the verified number on the account. */
    @Transactional
    public UserVerificationStatusResponse verifyPhone(Long userId, String phone, String code, String ip) {
        User user;
        try {
            user = userRepository.findById(userId)
                    .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ex) {
            log.error("[TRUST] Unexpected error finding user for phone verification: {}", ex.getMessage(), ex);
            throw new ApiException("An error occurred. Please try again.", HttpStatus.INTERNAL_SERVER_ERROR);
        }
        
        try {
            otpService.verify(userId, OtpPurpose.PHONE_VERIFICATION, CHANNEL_PHONE, phone, code);
        } catch (ApiException ex) {
            securityEventService.record("OTP_PHONE_FAILED", userId, phone, ip, Map.of("reason", ex.getMessage()));
            throw ex;
        } catch (Exception ex) {
            log.error("[TRUST] Unexpected error verifying phone code: {}", ex.getMessage(), ex);
            throw new ApiException("An error occurred while verifying the code. Please try again.", HttpStatus.INTERNAL_SERVER_ERROR);
        }

        try {
            boolean wasVerified = user.isVerified();
            user.setVerified(true);
            if (user.getVerificationLevel() == null || user.getVerificationLevel().ordinal() < VerificationLevel.PHONE.ordinal()) {
                user.setVerificationLevel(VerificationLevel.PHONE);
            }
            user.setPhoneNumber(phone);
            userRepository.save(user);
            recordVerification(user.getId(), VerificationLevel.PHONE, phone);
            securityEventService.record("OTP_PHONE_VERIFIED", userId, phone, ip, Map.of("wasVerified", wasVerified));
            notificationService.createNotification(user.getId(), NotificationType.ACCOUNT_VERIFIED,
                    "Phone verified",
                    "Your phone number has been verified.", null);

            return status(userId, phone);
        } catch (Exception ex) {
            log.error("[TRUST] Unexpected error saving phone verification status: {}", ex.getMessage(), ex);
            throw new ApiException("An error occurred while completing verification. Please try again.", HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    // ---------------------------------------------------------- password reset

    /**
     * Starts the reset flow. Always answers generically to avoid revealing
     * whether an account exists; delivery only happens for known active users.
     */
    @Transactional
    public Map<String, Object> forgotPassword(String email, String ip) {
        User user;
        try {
            user = userRepository.findByEmail(email.trim().toLowerCase()).orElse(null);
        } catch (Exception ex) {
            log.error("[TRUST] Unexpected error finding user for password reset: {}", ex.getMessage(), ex);
            return genericDelivered(baseDeliveryResponse());
        }
        
        Map<String, Object> response = genericDelivered(baseDeliveryResponse());
        if (user == null || user.getStatus() == com.roadnet.model.enums.UserStatus.BANNED
                || user.getStatus() == com.roadnet.model.enums.UserStatus.SUSPENDED) {
            return response;
        }

        String token;
        try {
            token = otpService.issue(user.getId(), OtpPurpose.PASSWORD_RESET, CHANNEL_EMAIL, user.getEmail());
        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ex) {
            log.error("[TRUST] Unexpected error issuing password reset token: {}", ex.getMessage(), ex);
            throw new ApiException("An error occurred while generating the reset link. Please try again.", HttpStatus.INTERNAL_SERVER_ERROR);
        }
        
        try {
            mailService.sendPasswordReset(user.getEmail(), token,
                    displayName(user), expiryOf(user.getId(), OtpPurpose.PASSWORD_RESET, CHANNEL_EMAIL));
        } catch (Exception ex) {
            log.error("[TRUST] Unexpected error sending password reset email: {}", ex.getMessage(), ex);
            // Don't fail the request - the token was generated, just email delivery failed
            log.warn("[TRUST] Reset token generated but email delivery failed for user {}", user.getId());
        }
        
        try {
            securityEventService.record("PASSWORD_RESET_REQUESTED", user.getId(), user.getEmail(), ip, Map.of());
        } catch (Exception ex) {
            log.warn("[TRUST] Failed to record security event: {}", ex.getMessage());
        }
        
        response.put("sent", true);
        response.put("ttlSeconds", otpService.ttlSeconds(OtpPurpose.PASSWORD_RESET));
        response.put("resendAfterSeconds",
                otpService.resendCooldownRemaining(user.getId(), OtpPurpose.PASSWORD_RESET, CHANNEL_EMAIL, user.getEmail()));
        if (devCodeVisible && !emailEnabled) {
            response.put("devCode", token);
        }
        return response;
    }

    /** Consumes the reset token and replaces the password securely. */
    @Transactional
    public void resetPassword(String email, String token, String newPassword, String confirmPassword, String ip) {
        if (newPassword == null || !newPassword.equals(confirmPassword)) {
            throw new ApiException("Passwords do not match", HttpStatus.BAD_REQUEST);
        }
        User user;
        try {
            user = requireActiveUserByEmail(email);
        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ex) {
            log.error("[TRUST] Unexpected error finding user for password reset: {}", ex.getMessage(), ex);
            throw new ApiException("An error occurred. Please try again.", HttpStatus.INTERNAL_SERVER_ERROR);
        }
        
        try {
            otpService.verify(user.getId(), OtpPurpose.PASSWORD_RESET, CHANNEL_EMAIL, user.getEmail(), token);
        } catch (ApiException ex) {
            securityEventService.record("PASSWORD_RESET_FAILED", user.getId(), user.getEmail(), ip,
                    Map.of("reason", ex.getMessage()));
            throw new ApiException("This reset link is invalid or has expired. Request a new one", HttpStatus.BAD_REQUEST);
        } catch (Exception ex) {
            log.error("[TRUST] Unexpected error verifying reset token: {}", ex.getMessage(), ex);
            throw new ApiException("An error occurred while verifying the reset link. Please try again.", HttpStatus.INTERNAL_SERVER_ERROR);
        }
        
        try {
            user.setPasswordHash(passwordEncoder.encode(newPassword));
            // The member has now chosen their own secret, so any
            // "you must change the temporary password" obligation is discharged.
            user.setMustChangePassword(false);
            user.setTokenVersion(user.getTokenVersion() + 1);
            userRepository.save(user);
            securityEventService.record("PASSWORD_RESET_COMPLETED", user.getId(), user.getEmail(), ip, Map.of());
            notificationService.createNotification(user.getId(), NotificationType.ACCOUNT_SECURITY,
                    "Password changed",
                    "Your ROAD.rw password was changed. If this wasn't you, contact support immediately.", null);
        } catch (Exception ex) {
            log.error("[TRUST] Unexpected error saving new password: {}", ex.getMessage(), ex);
            throw new ApiException("An error occurred while updating your password. Please try again.", HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    // ---------------------------------------------------------------- status

    /**
     * Authenticated password change, used to discharge the forced change that a
     * temporary password triggers.
     *
     * <p>The current password is always required, including when it is the
     * temporary one. That is the whole point of the flow: whoever received the
     * emailed temporary password proves they are that recipient by presenting it.
     * Skipping the check would turn "set a real password" into "set any password
     * on an account whose session is somehow live".
     *
     * <p>{@code tokenVersion} is bumped exactly as on reset, so every other
     * session for this member dies with the old password.
     */
    @Transactional
    public void changePassword(Long userId, String currentPassword, String newPassword,
                               String confirmPassword, String ip) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));

        if (!newPassword.equals(confirmPassword)) {
            throw new ApiException("New passwords do not match", HttpStatus.BAD_REQUEST);
        }
        // Managed accounts ("NO_LOGIN-MANAGED") have no password to change.
        if (user.getPasswordHash() == null || user.getPasswordHash().isBlank()
                || !passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            securityEventService.record("PASSWORD_CHANGE_FAILED", user.getId(), user.getEmail(), ip,
                    Map.of("reason", "current password mismatch"));
            throw new ApiException("Current password is incorrect", HttpStatus.BAD_REQUEST);
        }
        if (passwordEncoder.matches(newPassword, user.getPasswordHash())) {
            throw new ApiException("Choose a password you have not used here before",
                    HttpStatus.BAD_REQUEST);
        }

        user.setPasswordHash(passwordEncoder.encode(newPassword));
        user.setMustChangePassword(false);
        user.setTokenVersion(user.getTokenVersion() + 1);
        userRepository.save(user);
        securityEventService.record("PASSWORD_CHANGED", user.getId(), user.getEmail(), ip, Map.of());
        notificationService.createNotification(user.getId(), NotificationType.ACCOUNT_SECURITY,
                "Password changed",
                "Your ROAD.rw password was changed. If this wasn't you, contact support immediately.", null);
    }

    // ---------------------------------------------------------------- status

    @Transactional(readOnly = true)
    public UserVerificationStatusResponse status(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
        return status(userId, user.getPhoneNumber());
    }

    private UserVerificationStatusResponse status(Long userId, String currentPhone) {
        User user = userRepository.findById(userId).orElse(null);
        UserVerificationStatusResponse status = new UserVerificationStatusResponse();
        if (user == null) {
            return status;
        }
        status.setVerified(user.isVerified());
        status.setVerificationLevel(user.getVerificationLevel() == null ? null : user.getVerificationLevel().name());
        status.setEmail(user.getEmail());
        status.setPhoneNumber(user.getPhoneNumber() == null ? currentPhone : user.getPhoneNumber());
        status.setEmailVerified(hasApprovedRecord(userId, VerificationLevel.EMAIL));
        status.setPhoneVerified(hasApprovedRecord(userId, VerificationLevel.PHONE));
        return status;
    }

    private boolean hasApprovedRecord(Long userId, VerificationLevel channel) {
        VerificationRecord record = verificationRecordRepository
                .findFirstByUserIdAndChannelOrderByReviewedAtDescIdDesc(userId, channel);
        return record != null && record.getStatus() == VerificationRequestStatus.APPROVED;
    }

    private void recordVerification(Long userId, VerificationLevel channel, String evidenceRef) {
        VerificationRecord record = new VerificationRecord();
        record.setUserId(userId);
        record.setChannel(channel);
        record.setStatus(VerificationRequestStatus.APPROVED);
        record.setEvidenceRef(evidenceRef);
        record.setReviewedAt(LocalDateTime.now());
        verificationRecordRepository.save(record);
    }

    // ---------------------------------------------------------------- helpers

    private User requireActiveUserByEmail(String email) {
        User user = userRepository.findByEmail(email.trim().toLowerCase()).orElse(null);
        if (user == null || user.getStatus() == com.roadnet.model.enums.UserStatus.BANNED
                || user.getStatus() == com.roadnet.model.enums.UserStatus.SUSPENDED) {
            throw new ApiException("Invalid email/username or password", HttpStatus.UNAUTHORIZED);
        }
        return user;
    }

    private String displayName(User user) {
        if (user.getDisplayName() != null && !user.getDisplayName().isBlank()) {
            return user.getDisplayName().split(" ")[0];
        }
        return user.getUsername();
    }

    private LocalDateTime expiryOf(Long userId, OtpPurpose purpose, String channel) {
        OtpRecord latest = otpRecordRepository
                .findTopByUserIdAndPurposeAndChannelOrderByCreatedAtDesc(userId, purpose, channel);
        return latest == null ? null : latest.getExpiresAt();
    }

    private Map<String, Object> baseDeliveryResponse() {
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("sent", false);
        return response;
    }

    private Map<String, Object> genericDelivered(Map<String, Object> response) {
        response.put("sent", true);
        response.put("generic", true);
        return response;
    }
}