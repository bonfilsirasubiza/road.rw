package com.roadnet.service.trust;

import com.roadnet.dto.AuthResponse;
import com.roadnet.dto.UserResponse;
import com.roadnet.exception.ApiException;
import com.roadnet.model.OtpRecord;
import com.roadnet.model.User;
import com.roadnet.model.VerificationRecord;
import com.roadnet.model.enums.NotificationType;
import com.roadnet.model.enums.OtpPurpose;
import com.roadnet.model.enums.UserStatus;
import com.roadnet.model.enums.VerificationLevel;
import com.roadnet.repository.OtpRecordRepository;
import com.roadnet.repository.UserRepository;
import com.roadnet.repository.VerificationRecordRepository;
import com.roadnet.security.JwtService;
import com.roadnet.service.MailService;
import com.roadnet.service.NotificationService;
import com.roadnet.service.UserMapper;
import com.roadnet.service.trust.ContactValidationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AccountTrustServiceTest {

    private OtpService otpService;
    private OtpRecordRepository otpRecordRepository;
    private UserRepository userRepository;
    private VerificationRecordRepository verificationRecordRepository;
    private MailService mailService;
    private PhoneGateway phoneGateway;
    private PasswordEncoder passwordEncoder;
    private JwtService jwtService;
    private UserMapper userMapper;
    private NotificationService notificationService;
    private SecurityEventService securityEventService;
    private ContactValidationService contactValidation;

    private AccountTrustService service(boolean emailEnabled, boolean devCodeVisible) {
        return new AccountTrustService(otpService, otpRecordRepository, userRepository, verificationRecordRepository,
                mailService, phoneGateway, passwordEncoder, jwtService, userMapper, notificationService,
                securityEventService, contactValidation, emailEnabled, devCodeVisible);
    }

    @BeforeEach
    void setUp() {
        otpService = mock(OtpService.class);
        otpRecordRepository = mock(OtpRecordRepository.class);
        userRepository = mock(UserRepository.class);
        verificationRecordRepository = mock(VerificationRecordRepository.class);
        mailService = mock(MailService.class);
        phoneGateway = mock(PhoneGateway.class);
        passwordEncoder = mock(PasswordEncoder.class);
        jwtService = mock(JwtService.class);
        userMapper = mock(UserMapper.class);
        notificationService = mock(NotificationService.class);
        securityEventService = mock(SecurityEventService.class);
        contactValidation = mock(ContactValidationService.class);
    }

    private User activeUser(String email) {
        User user = new User();
        user.setId(10L);
        user.setEmail(email);
        user.setUsername("diane");
        user.setDisplayName("Diane Mukisa");
        user.setStatus(UserStatus.ACTIVE);
        return user;
    }

    @Test
    void emailCodeIsExposedOnlyWhenDevCodeVisibleAndDeliveryDisabled() {
        when(userRepository.findByEmail("diane@example.com")).thenReturn(Optional.of(activeUser("diane@example.com")));
        when(otpService.issue(10L, OtpPurpose.EMAIL_VERIFICATION, "EMAIL", "diane@example.com")).thenReturn("483920");
        OtpRecord latest = new OtpRecord();
        latest.setExpiresAt(LocalDateTime.now().plusMinutes(15));
        when(otpRecordRepository.findTopByUserIdAndPurposeAndChannelOrderByCreatedAtDesc(10L, OtpPurpose.EMAIL_VERIFICATION, "EMAIL"))
                .thenReturn(latest);

        Map<String, Object> dev = service(false, true)
                .sendEmailVerification("diane@example.com", "127.0.0.1");

        verify(mailService).sendEmailVerification(eq("diane@example.com"), eq("483920"), any(), any());
        verify(securityEventService).record(eq("OTP_EMAIL_REQUESTED"), eq(10L), any(), any(), any());
        assertThat(dev.get("devCode")).isEqualTo("483920");

        Map<String, Object> prod = service(true, false)
                .sendEmailVerification("diane@example.com", "127.0.0.1");
        assertThat(prod).doesNotContainKey("devCode");
    }

    @Test
    void emailCodeForUnknownUserReturnsGenericResponseWithoutSending() {
        when(userRepository.findByEmail("ghost@example.com")).thenReturn(Optional.empty());

        Map<String, Object> response = service(false, true)
                .sendEmailVerification("ghost@example.com", "127.0.0.1");

        assertThat(response.get("generic")).isEqualTo(true);
        assertThat(response.get("sent")).isEqualTo(true);
        verify(mailService, never()).sendEmailVerification(any(), any(), any(), any());
    }

    @Test
    void verifyEmailPromotesUserAndCreatesApprovedRecord() {
        User user = activeUser("diane@example.com");
        when(userRepository.findByEmail("diane@example.com")).thenReturn(Optional.of(user));
        when(otpService.ttlSeconds(OtpPurpose.EMAIL_VERIFICATION)).thenReturn(900L);
        when(jwtService.generateToken(user)).thenReturn("JWT");
        when(userMapper.toResponse(user)).thenReturn(new UserResponse());

        AuthResponse result = service(false, true)
                .verifyEmail("diane@example.com", "483920", "127.0.0.1");

        assertThat(user.isVerified()).isTrue();
        assertThat(result.getToken()).isEqualTo("JWT");
        ArgumentCaptor<VerificationRecord> captor = ArgumentCaptor.forClass(VerificationRecord.class);
        verify(verificationRecordRepository).save(captor.capture());
        assertThat(captor.getValue().getChannel()).isEqualTo(VerificationLevel.EMAIL);
        assertThat(captor.getValue().getStatus().name()).isEqualTo("APPROVED");
        verify(securityEventService).record(eq("OTP_EMAIL_VERIFIED"), eq(10L), any(), any(), any());
        verify(notificationService).createNotification(eq(10L), eq(NotificationType.ACCOUNT_VERIFIED), any(), any(), any());
    }

    @Test
    void verifyEmailPropagatesOtpFailureAndLogsSecurityEvent() {
        User user = activeUser("diane@example.com");
        when(userRepository.findByEmail("diane@example.com")).thenReturn(Optional.of(user));
        org.mockito.Mockito.doThrow(new ApiException("That code is incorrect. Please try again", org.springframework.http.HttpStatus.BAD_REQUEST))
                .when(otpService).verify(10L, OtpPurpose.EMAIL_VERIFICATION, "EMAIL", "diane@example.com", "000000");

        assertThatThrownBy(() -> service(false, true).verifyEmail("diane@example.com", "000000", "127.0.0.1"))
                .isInstanceOf(ApiException.class);
        verify(securityEventService).record(eq("OTP_EMAIL_FAILED"), eq(10L), any(), any(), any());
    }

    @Test
    void verifyPhoneStoresNumberAndRaisesVerificationLevel() {
        User user = activeUser("diane@example.com");
        when(userRepository.findById(10L)).thenReturn(Optional.of(user));

        service(false, true).verifyPhone(10L, "+256712000111", "971234", "127.0.0.1");

        assertThat(user.getPhoneNumber()).isEqualTo("+256712000111");
        assertThat(user.getVerificationLevel()).isEqualTo(VerificationLevel.PHONE);
        verify(securityEventService).record(eq("OTP_PHONE_VERIFIED"), eq(10L), any(), any(), any());
    }

    @Test
    void sendPhoneVerificationSurfacesUnconfiguredGateway() {
        User user = activeUser("diane@example.com");
        when(userRepository.findById(10L)).thenReturn(Optional.of(user));
        when(phoneGateway.isConfigured()).thenReturn(false);
        when(otpService.issue(10L, OtpPurpose.PHONE_VERIFICATION, "PHONE", "+256712000111")).thenReturn("971234");
        org.mockito.Mockito.doThrow(new IllegalStateException("no provider"))
                .when(phoneGateway).sendVerificationCode("+256712000111", "971234");

        assertThatThrownBy(() -> service(false, true).sendPhoneVerification(10L, "+256712000111", "127.0.0.1"))
                .isInstanceOf(ApiException.class);
    }

    @Test
    void forgotPasswordForUnknownEmailNeverSends() {
        when(userRepository.findByEmail("ghost@example.com")).thenReturn(Optional.empty());

        Map<String, Object> response = service(false, true).forgotPassword("ghost@example.com", "127.0.0.1");

        assertThat(response.get("generic")).isEqualTo(true);
        verify(otpService, never()).issue(any(), any(), any(), any());
        verify(mailService, never()).sendPasswordReset(any(), any(), any(), any());
    }

    @Test
    void resetPasswordRejectsMismatchedPasswords() {
        User user = activeUser("diane@example.com");
        when(userRepository.findByEmail("diane@example.com")).thenReturn(Optional.of(user));

        assertThatThrownBy(() -> service(false, true)
                .resetPassword("diane@example.com", "token", "NewPass1!", "Different1!", "127.0.0.1"))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("do not match");
        verify(otpService, never()).verify(any(), any(), any(), any(), any());
    }

    @Test
    void resetPasswordRejectsInvalidTokenAndLogsFailure() {
        User user = activeUser("diane@example.com");
        when(userRepository.findByEmail("diane@example.com")).thenReturn(Optional.of(user));
        org.mockito.Mockito.doThrow(new ApiException("invalid", org.springframework.http.HttpStatus.BAD_REQUEST))
                .when(otpService).verify(10L, OtpPurpose.PASSWORD_RESET, "EMAIL", "diane@example.com", "token");

        assertThatThrownBy(() -> service(false, true)
                .resetPassword("diane@example.com", "token", "NewPass1!", "NewPass1!", "127.0.0.1"))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("invalid or has expired");
        verify(securityEventService).record(eq("PASSWORD_RESET_FAILED"), eq(10L), any(), any(), any());
    }

    @Test
    void resetPasswordReencodesAndBumpsTokenVersion() {
        User user = activeUser("diane@example.com");
        when(userRepository.findByEmail("diane@example.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.encode("NewPass1!")).thenReturn("ENC");
        assertThat(user.getTokenVersion()).isZero();

        service(false, true).resetPassword("diane@example.com", "token", "NewPass1!", "NewPass1!", "127.0.0.1");

        assertThat(user.getPasswordHash()).isEqualTo("ENC");
        assertThat(user.getTokenVersion()).isEqualTo(1);
        verify(securityEventService).record(eq("PASSWORD_RESET_COMPLETED"), eq(10L), any(), any(), any());
        verify(notificationService).createNotification(eq(10L), eq(NotificationType.ACCOUNT_SECURITY), any(), any(), any());
    }

    // ------------------------------------------- authenticated change-password

    @Test
    void changePasswordClearsForcedFlagAndInvalidatesOtherSessions() {
        User user = activeUser("frank@example.com");
        user.setMustChangePassword(true);
        user.setPasswordHash("HASH");
        when(userRepository.findById(10L)).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("TempPass1!", "HASH")).thenReturn(true);
        when(passwordEncoder.matches("RealPass1!", "HASH")).thenReturn(false);
        when(passwordEncoder.encode("RealPass1!")).thenReturn("NEW_HASH");

        service(false, true).changePassword(10L, "TempPass1!", "RealPass1!", "RealPass1!", "10.0.0.5");

        assertThat(user.getPasswordHash()).isEqualTo("NEW_HASH");
        assertThat(user.isMustChangePassword())
                .as("the forced obligation is discharged once the password is replaced")
                .isFalse();
        assertThat(user.getTokenVersion())
                .as("bumping the version is what kills sessions opened with the temporary password")
                .isEqualTo(1);
        verify(notificationService).createNotification(eq(10L), eq(NotificationType.ACCOUNT_SECURITY), any(), any(), any());
    }

    @Test
    void changePasswordRejectsTheWrongCurrentPasswordAndLeavesTheForcedFlagSet() {
        User user = activeUser("grace@example.com");
        user.setMustChangePassword(true);
        user.setPasswordHash("HASH");
        when(userRepository.findById(10L)).thenReturn(Optional.of(user));
        when(passwordEncoder.matches(anyString(), anyString())).thenReturn(false);

        assertThatThrownBy(() -> service(false, true)
                .changePassword(10L, "WrongPass1!", "RealPass1!", "RealPass1!", "10.0.0.5"))
                .hasMessageContaining("Current password is incorrect");

        // Proving you know the emailed secret is the entire point of asking for it.
        assertThat(user.isMustChangePassword()).isTrue();
        assertThat(user.getTokenVersion()).isZero();
        verify(securityEventService).record(eq("PASSWORD_CHANGE_FAILED"), eq(10L), any(), any(), any());
    }

    @Test
    void changePasswordRejectsReusingTheSamePassword() {
        User user = activeUser("henry@example.com");
        user.setPasswordHash("HASH");
        when(userRepository.findById(10L)).thenReturn(Optional.of(user));
        when(passwordEncoder.matches(anyString(), anyString())).thenReturn(true);

        assertThatThrownBy(() -> service(false, true)
                .changePassword(10L, "SamePass1!", "SamePass1!", "SamePass1!", "10.0.0.5"))
                .hasMessageContaining("not used here before");
    }

    @Test
    void changePasswordRejectsMismatchedConfirmation() {
        User user = activeUser("iris@example.com");
        user.setPasswordHash("HASH");
        when(userRepository.findById(10L)).thenReturn(Optional.of(user));

        assertThatThrownBy(() -> service(false, true)
                .changePassword(10L, "OldPass1!", "NewPass1!", "Different1!", "10.0.0.5"))
                .hasMessageContaining("do not match");
    }

    @Test
    void statusReflectsVerifiedChannels() {
        User user = activeUser("diane@example.com");
        user.setVerified(true);
        when(userRepository.findById(10L)).thenReturn(Optional.of(user));
        VerificationRecord approved = new VerificationRecord();
        approved.setStatus(com.roadnet.model.enums.VerificationRequestStatus.APPROVED);
        when(verificationRecordRepository.findFirstByUserIdAndChannelOrderByReviewedAtDescIdDesc(10L, VerificationLevel.EMAIL))
                .thenReturn(approved);
        when(verificationRecordRepository.findFirstByUserIdAndChannelOrderByReviewedAtDescIdDesc(10L, VerificationLevel.PHONE))
                .thenReturn(null);

        var status = service(false, true).status(10L);

        assertThat(status.isVerified()).isTrue();
        assertThat(status.isEmailVerified()).isTrue();
        assertThat(status.isPhoneVerified()).isFalse();
    }
}