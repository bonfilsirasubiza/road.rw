package com.roadnet.receipt;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.roadnet.currency.service.CurrencyRateService;
import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.model.enums.Role;
import com.roadnet.payment.model.PaymentIntent;
import com.roadnet.payment.model.PaymentIntentStatus;
import com.roadnet.payment.repository.PaymentIntentRepository;
import com.roadnet.receipt.model.Receipt;
import com.roadnet.receipt.repository.ReceiptRepository;
import com.roadnet.receipt.service.ReceiptPdfRenderer;
import com.roadnet.receipt.service.ReceiptService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ReceiptServiceTest {

    @Mock
    private com.roadnet.receipt.repository.ReceiptRepository receiptRepository;
    @Mock
    private com.roadnet.payment.repository.PaymentIntentRepository intentRepository;
    @Mock
    private com.roadnet.currency.service.CurrencyRateService currencyRateService;
    @Mock
    private com.roadnet.receipt.service.ReceiptPdfRenderer pdfRenderer;

    private ReceiptService service;

    @BeforeEach
    void setUp() {
        service = new ReceiptService(receiptRepository, intentRepository, currencyRateService,
                pdfRenderer, new com.fasterxml.jackson.databind.ObjectMapper(), "https://road.rw/receipts");
    }

    private com.roadnet.model.User user(long id, com.roadnet.model.enums.Role role) {
        com.roadnet.model.User u = new com.roadnet.model.User();
        ReflectionTestUtils.setField(u, "id", id);
        u.setRole(role);
        return u;
    }

    private com.roadnet.payment.model.PaymentIntent intent(long id, long userId, com.roadnet.payment.model.PaymentIntentStatus status) {
        com.roadnet.payment.model.PaymentIntent i = new com.roadnet.payment.model.PaymentIntent();
        ReflectionTestUtils.setField(i, "id", id);
        i.setUserId(userId);
        i.setAmountMinor(100);
        i.setCurrency("USD");
        i.setPaymentMethod("CARD");
        i.setPurpose("BOOKING");
        i.setStatus(status);
        i.setProviderName("stripe");
        i.setIdempotencyKey("key-" + id);
        return i;
    }

    private void stubRateAndSequence() {
        when(currencyRateService.snapshot("USD"))
                .thenReturn(new com.roadnet.currency.service.CurrencyRateService.RateSnapshot(
                        "USD", new BigDecimal("1300"), java.time.LocalDateTime.now()));
        when(currencyRateService.toBaseMinor("USD", 100)).thenReturn(1300L);
        when(receiptRepository.nextReceiptSeq()).thenReturn(1000001L);
    }

    private Receipt existing(long intentId) {
        Receipt r = new Receipt();
        r.setReceiptNumber("RCP-2026-01000001");
        r.setPaymentIntentId(intentId);
        return r;
    }

    @Test
    void issuesExactlyOneReceiptForASuccessfulIntent() {
        stubRateAndSequence();
        when(intentRepository.findById(5L)).thenReturn(Optional.of(intent(5, 1, com.roadnet.payment.model.PaymentIntentStatus.SUCCEEDED)));
        when(receiptRepository.findByPaymentIntentId(5L)).thenReturn(Optional.empty());
        when(receiptRepository.save(any(com.roadnet.receipt.model.Receipt.class))).thenAnswer(inv -> inv.getArgument(0));

        com.roadnet.receipt.model.Receipt receipt = service.getOrCreateForIntent(user(1, com.roadnet.model.enums.Role.USER), 5L);

        assertThat(receipt.getReceiptNumber()).matches("RCP-\\d{4}-\\d{7}");
        assertThat(receipt.getVerificationCode()).hasSizeGreaterThanOrEqualTo(10);
        assertThat(receipt.getBaseAmountMinor()).isEqualTo(1300);
        assertThat(receipt.getExchangeRate()).isEqualByComparingTo("1300");
        assertThat(receipt.getStatus()).isEqualTo("SUCCEEDED");
        assertThat(receipt.getPayloadJson()).contains("\"paymentIntentId\":5");
        verify(receiptRepository).save(any(com.roadnet.receipt.model.Receipt.class));
    }

    @Test
    void returnsTheExistingReceiptAndNeverReissues() {
        when(intentRepository.findById(5L)).thenReturn(Optional.of(intent(5, 1, com.roadnet.payment.model.PaymentIntentStatus.SUCCEEDED)));
        when(receiptRepository.findByPaymentIntentId(5L)).thenReturn(Optional.of(existing(5L)));

        com.roadnet.receipt.model.Receipt receipt = service.getOrCreateForIntent(user(1, com.roadnet.model.enums.Role.USER), 5L);

        assertThat(receipt.getReceiptNumber()).isEqualTo("RCP-2026-01000001");
        verify(receiptRepository, never()).save(any());
    }

    @Test
    void refusesToIssueForANonSuccessfulPayment() {
        when(intentRepository.findById(5L)).thenReturn(Optional.of(intent(5, 1, com.roadnet.payment.model.PaymentIntentStatus.PROCESSING)));
        when(receiptRepository.findByPaymentIntentId(5L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getOrCreateForIntent(user(1, com.roadnet.model.enums.Role.USER), 5L))
                .isInstanceOf(com.roadnet.exception.ApiException.class)
                .hasMessageContaining("successful payment");
        verify(receiptRepository, never()).save(any());
    }

    @Test
    void unknownIntentIsNotFound() {
        when(intentRepository.findById(99L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.getOrCreateForIntent(user(1, com.roadnet.model.enums.Role.USER), 99L))
                .isInstanceOf(com.roadnet.exception.ApiException.class)
                .hasMessageContaining("not found");
    }

    @Test
    void aUserCannotReadAnotherUsersReceipt() {
        when(intentRepository.findById(5L)).thenReturn(Optional.of(intent(5, 7, com.roadnet.payment.model.PaymentIntentStatus.SUCCEEDED)));
        assertThatThrownBy(() -> service.getOrCreateForIntent(user(1, com.roadnet.model.enums.Role.USER), 5L))
                .isInstanceOf(com.roadnet.exception.ApiException.class)
                .hasMessageContaining("Not allowed");
    }

    @Test
    void concurrentIssuanceConvergesOnOneRowViaTheUniqueConstraint() {
        stubRateAndSequence();
        when(intentRepository.findById(5L)).thenReturn(Optional.of(intent(5, 1, com.roadnet.payment.model.PaymentIntentStatus.SUCCEEDED)));
        when(receiptRepository.findByPaymentIntentId(5L))
                .thenReturn(Optional.empty())
                .thenReturn(Optional.of(existing(5L)));
        when(receiptRepository.save(any(com.roadnet.receipt.model.Receipt.class)))
                .thenThrow(new DataIntegrityViolationException("uq_receipts_intent"));

        com.roadnet.receipt.model.Receipt receipt = service.getOrCreateForIntent(user(1, com.roadnet.model.enums.Role.USER), 5L);

        assertThat(receipt.getReceiptNumber()).isEqualTo("RCP-2026-01000001");
    }

    @Test
    void adminMayReadAnyReceipt() {
        when(intentRepository.findById(5L)).thenReturn(Optional.of(intent(5, 7, com.roadnet.payment.model.PaymentIntentStatus.SUCCEEDED)));
        when(receiptRepository.findByPaymentIntentId(5L)).thenReturn(Optional.of(existing(5L)));

        assertThat(service.getOrCreateForIntent(user(1, com.roadnet.model.enums.Role.SUPER_ADMIN), 5L))
                .isNotNull();
    }
}
