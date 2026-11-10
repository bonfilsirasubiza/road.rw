package com.roadnet.service.trust;

import com.roadnet.exception.ApiException;
import com.roadnet.model.OtpRecord;
import com.roadnet.model.enums.OtpPurpose;
import com.roadnet.model.enums.OtpStatus;
import com.roadnet.repository.OtpRecordRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class OtpServiceTest {

    private OtpRecordRepository repository;
    private OtpService service;

    @BeforeEach
    void setUp() {
        repository = mock(OtpRecordRepository.class);
        service = new OtpService(repository, 15, 10, 30, 5, 60, 6);
        when(repository.findByUserIdAndPurposeAndChannelAndTargetOrderByCreatedAtDesc(
                any(), any(), any(), any())).thenReturn(Collections.emptyList());
    }

    private OtpRecord lastIssued() {
        ArgumentCaptor<OtpRecord> captor = ArgumentCaptor.forClass(OtpRecord.class);
        verify(repository).save(captor.capture());
        return captor.getValue();
    }

    /** Points the repository lookup for the user/purpose/channel at a record. */
    private void givenLookup(OtpRecord record) {
        when(repository.findByUserIdAndPurposeAndChannelAndTargetOrderByCreatedAtDesc(
                any(), any(), any(), any())).thenReturn(List.of(record));
    }

    @Test
    void issueStoresOnlySaltedHashNeverTheRawCode() {
        String code = service.issue(1L, OtpPurpose.EMAIL_VERIFICATION, "EMAIL", "diane@example.com");

        OtpRecord saved = lastIssued();
        assertThat(code).hasSize(6).matches("\\d{6}");
        assertThat(saved.getStatus()).isEqualTo(OtpStatus.PENDING);
        assertThat(saved.getCodeHash()).hasSize(64).isNotEqualTo(code);
        assertThat(saved.getSalt()).isNotBlank();
        assertThat(saved.getCodeHash()).doesNotContain(code);
        assertThat(saved.getExpiresAt()).isAfter(LocalDateTime.now());
        assertThat(saved.getMaxAttempts()).isEqualTo(5);
    }

    @Test
    void issueOnPendingCodeWithinCooldownIsRejected() {
        OtpRecord pending = new OtpRecord();
        pending.setStatus(OtpStatus.PENDING);
        pending.setExpiresAt(LocalDateTime.now().plusMinutes(10));
        pending.setResendAt(LocalDateTime.now().plusSeconds(45));
        givenLookup(pending);

        assertThatThrownBy(() -> service.issue(1L, OtpPurpose.EMAIL_VERIFICATION, "EMAIL", "diane@example.com"))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("before requesting a new code");
    }

    @Test
    void issueOutsideCooldownRevokesTheSupersededPendingCode() {
        OtpRecord pending = new OtpRecord();
        pending.setStatus(OtpStatus.PENDING);
        pending.setExpiresAt(LocalDateTime.now().plusMinutes(10));
        pending.setResendAt(LocalDateTime.now().minusSeconds(5));
        givenLookup(pending);

        service.issue(1L, OtpPurpose.EMAIL_VERIFICATION, "EMAIL", "diane@example.com");

        assertThat(pending.getStatus()).isEqualTo(OtpStatus.REVOKED);
        assertThat(pending.getRevokedAt()).isNotNull();
    }

    @Test
    void verifyConsumesTheCorrectCodeAndRevokesOthers() {
        String code = service.issue(1L, OtpPurpose.EMAIL_VERIFICATION, "EMAIL", "diane@example.com");
        OtpRecord saved = lastIssued();
        givenLookup(saved);

        service.verify(1L, OtpPurpose.EMAIL_VERIFICATION, "EMAIL", "diane@example.com", code);

        assertThat(saved.getStatus()).isEqualTo(OtpStatus.VERIFIED);
        assertThat(saved.getVerifiedAt()).isNotNull();
        verify(repository).revokePending(eq(1L), eq(OtpPurpose.EMAIL_VERIFICATION), eq(OtpStatus.REVOKED));
    }

    @Test
    void verifyWithWrongCodeIncrementsAttempts() {
        String code = service.issue(1L, OtpPurpose.EMAIL_VERIFICATION, "EMAIL", "diane@example.com");
        OtpRecord saved = lastIssued();
        givenLookup(saved);

        assertThatThrownBy(() -> service.verify(1L, OtpPurpose.EMAIL_VERIFICATION, "EMAIL", "diane@example.com", "000000"))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("incorrect");
        assertThat(saved.getAttempts()).isEqualTo(1);
        assertThat(saved.getStatus()).isEqualTo(OtpStatus.PENDING);
    }

    @Test
    void verifyWithExpiredCodeMarksTheRecordExpired() {
        String code = service.issue(1L, OtpPurpose.EMAIL_VERIFICATION, "EMAIL", "diane@example.com");
        OtpRecord saved = lastIssued();
        saved.setExpiresAt(LocalDateTime.now().minusSeconds(1));
        givenLookup(saved);

        assertThatThrownBy(() -> service.verify(1L, OtpPurpose.EMAIL_VERIFICATION, "EMAIL", "diane@example.com", code))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("expired");
        assertThat(saved.getStatus()).isEqualTo(OtpStatus.EXPIRED);
    }

    @Test
    void verifyAfterMaxAttemptsLocksTheCode() {
        String code = service.issue(1L, OtpPurpose.EMAIL_VERIFICATION, "EMAIL", "diane@example.com");
        OtpRecord saved = lastIssued();
        saved.setAttempts(5);
        givenLookup(saved);

        assertThatThrownBy(() -> service.verify(1L, OtpPurpose.EMAIL_VERIFICATION, "EMAIL", "diane@example.com", code))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("failed attempts");
        assertThat(saved.getStatus()).isEqualTo(OtpStatus.EXPIRED);
    }

    @Test
    void verifyRejectsReusedCode() {
        assertThatThrownBy(() -> service.verify(1L, OtpPurpose.EMAIL_VERIFICATION, "EMAIL", "diane@example.com", "123456"))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("already been used");
    }

    @Test
    void resendCooldownRemainingReportsPendingWindow() {
        OtpRecord pending = new OtpRecord();
        pending.setStatus(OtpStatus.PENDING);
        pending.setResendAt(LocalDateTime.now().plusSeconds(90));
        when(repository.findByUserIdAndPurposeAndChannelAndTargetOrderByCreatedAtDesc(
                any(), any(), any(), any())).thenReturn(List.of(pending));

        assertThat(service.resendCooldownRemaining(1L, OtpPurpose.EMAIL_VERIFICATION, "EMAIL", "diane@example.com"))
                .isGreaterThan(0)
                .isLessThanOrEqualTo(90);
    }

    @Test
    void sweepExpiresStalePendingRecords() {
        OtpRecord stale = new OtpRecord();
        stale.setStatus(OtpStatus.PENDING);
        when(repository.findExpiredPending(any())).thenReturn(List.of(stale));

        service.expireStaleRecords();

        assertThat(stale.getStatus()).isEqualTo(OtpStatus.EXPIRED);
    }
}