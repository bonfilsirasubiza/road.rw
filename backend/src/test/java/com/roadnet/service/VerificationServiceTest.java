package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.model.VerificationAttempt;
import com.roadnet.model.VerificationDocumentRegistry;
import com.roadnet.model.enums.VerificationRequestStatus;
import com.roadnet.repository.UserRepository;
import com.roadnet.repository.VerificationAttemptRepository;
import com.roadnet.repository.VerificationDocumentRegistryRepository;
import com.roadnet.repository.VerificationRecordRepository;
import com.roadnet.service.AuditService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import java.time.LocalDateTime;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class VerificationServiceTest {

    private final VerificationRecordRepository recordRepository = mock(VerificationRecordRepository.class);
    private final VerificationAttemptRepository attemptRepository = mock(VerificationAttemptRepository.class);
    private final VerificationDocumentRegistryRepository documentRegistryRepository = mock(VerificationDocumentRegistryRepository.class);
    private final UserRepository userRepository = mock(UserRepository.class);
    private final AuditService auditService = mock(AuditService.class);

    private VerificationService service;

    @BeforeEach
    void setUp() {
        service = new VerificationService(
                recordRepository, attemptRepository, documentRegistryRepository, userRepository, auditService);
    }

    @Test
    void manualReviewWhenOcrUnavailable() {
        when(attemptRepository.countByUserIdSince(any(), any())).thenReturn(0L);
        when(documentRegistryRepository.findByIdNumberHashAndChannel(any(), any()))
                .thenReturn(java.util.Optional.empty());

        Map<String, Object> result = service.attemptIdentityVerification(
                1L, "hash123", "5678", "ID");

        assertThat(result.get("status")).isEqualTo(VerificationRequestStatus.MANUAL_REVIEW.name());
        assertThat(result.get("lockedOut")).isEqualTo(false);
        assertThat(result.get("duplicate")).isEqualTo(false);
        assertThat(result.get("message").toString()).contains("manual review");
        verify(attemptRepository).save(any());
    }

    @Test
    void lockoutAfterFiveAttempts() {
        when(attemptRepository.countByUserIdSince(any(), any())).thenReturn(5L);

        Map<String, Object> result = service.attemptIdentityVerification(
                1L, "hash123", "5678", "ID");

        assertThat(result.get("status")).isEqualTo(VerificationRequestStatus.REJECTED.name());
        assertThat(result.get("lockedOut")).isEqualTo(true);
        assertThat(result.get("attemptsRemaining")).isEqualTo(0);
        assertThat(result.get("message").toString()).contains("24 hours");
    }

    @Test
    void duplicateDocumentRejected() {
        when(attemptRepository.countByUserIdSince(any(), any())).thenReturn(0L);
        com.roadnet.model.VerificationDocumentRegistry existing = new com.roadnet.model.VerificationDocumentRegistry();
        existing.setFirstUserId(99L);
        when(documentRegistryRepository.findByIdNumberHashAndChannel(any(), any()))
                .thenReturn(java.util.Optional.of(existing));

        Map<String, Object> result = service.attemptIdentityVerification(
                1L, "hash123", "5678", "ID");

        assertThat(result.get("status")).isEqualTo(VerificationRequestStatus.REJECTED.name());
        assertThat(result.get("duplicate")).isEqualTo(true);
        assertThat(result.get("message").toString()).contains("another account");
    }

    @Test
    void duplicateDocumentOwnSubmissionAllowed() {
        when(attemptRepository.countByUserIdSince(any(), any())).thenReturn(0L);
        com.roadnet.model.VerificationDocumentRegistry existing = new com.roadnet.model.VerificationDocumentRegistry();
        existing.setFirstUserId(1L); // same user
        when(documentRegistryRepository.findByIdNumberHashAndChannel(any(), any()))
                .thenReturn(java.util.Optional.of(existing));

        Map<String, Object> result = service.attemptIdentityVerification(
                1L, "hash123", "5678", "ID");

        assertThat(result.get("duplicate")).isEqualTo(false);
        assertThat(result.get("status")).isEqualTo(VerificationRequestStatus.MANUAL_REVIEW.name());
    }

    @Test
    void attemptsRemainingDecrements() {
        when(attemptRepository.countByUserIdSince(any(), any())).thenReturn(2L);
        when(documentRegistryRepository.findByIdNumberHashAndChannel(any(), any()))
                .thenReturn(java.util.Optional.empty());

        Map<String, Object> result = service.attemptIdentityVerification(
                1L, "hash123", "5678", "ID");

        assertThat(result.get("attemptsRemaining")).isEqualTo(3);
    }

    @Test
    void maxAttemptsConstant() {
        assertThat(VerificationService.MAX_VERIFICATION_ATTEMPTS).isEqualTo(5);
    }
}
