package com.roadnet.controller;

import com.roadnet.model.User;
import com.roadnet.payment.model.PaymentIntent;
import com.roadnet.payment.model.PaymentIntentStatus;
import com.roadnet.payment.repository.PaymentIntentRepository;
import com.roadnet.receipt.model.Receipt;
import com.roadnet.receipt.repository.ReceiptRepository;
import com.roadnet.support.AbstractIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * End-to-end traceability for Section 3: a successful payment yields one
 * immutable receipt that maps to RWF, is downloadable as a real PDF, and is
 * verifiable by an opaque code without a session.
 */
class ReceiptEndpointIntegrationTest extends AbstractIntegrationTest {

    @Autowired
    private PaymentIntentRepository intentRepository;
    @Autowired
    private ReceiptRepository receiptRepository;

    private PaymentIntent succeededIntent(User user, String currency, long amountMinor) {
        PaymentIntent intent = new PaymentIntent();
        intent.setUserId(user.getId());
        intent.setAmountMinor(amountMinor);
        intent.setCurrency(currency);
        intent.setPaymentMethod("CARD");
        intent.setPurpose("BOOKING");
        intent.setStatus(PaymentIntentStatus.SUCCEEDED);
        intent.setProviderName("stripe");
        intent.setProviderPaymentId("pi_test_" + System.nanoTime());
        intent.setIdempotencyKey("itest-" + System.nanoTime());
        return intentRepository.save(intent);
    }

    @Test
    void issuesAnImmutableReceiptThenServesItAsPdf() throws Exception {
        User user = data.createUser();
        PaymentIntent intent = issueSucceeded(user);

        String body = mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .get("/api/receipts/payment-intents/" + intent.getId()).with(as(user)))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.receiptNumber").exists())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.baseCurrency").value("RWF"))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.baseAmountMinor").value(1300))
                .andReturn().getResponse().getContentAsString();

        String receiptNumber = objectMapper.readTree(body).path("receiptNumber").asText();
        String verificationCode = objectMapper.readTree(body).path("verificationCode").asText();
        assertThat(receiptNumber).matches("RCP-\\d{4}-\\d{7}");

        // Idempotent: a second fetch returns the same document.
        mockMvc.perform(
                        org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                                .get("/api/receipts/payment-intents/" + intent.getId()).with(as(user)))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.receiptNumber").value(receiptNumber));

        // Only one row exists for the intent.
        assertThat(receiptRepository.findByPaymentIntentId(intent.getId())).isPresent();

        byte[] pdf = mockMvc.perform(
                        org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                                .get("/api/receipts/" + receiptNumber + "/pdf").with(as(user)))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.content().contentTypeCompatibleWith(MediaType.APPLICATION_PDF))
                .andReturn().getResponse().getContentAsByteArray();
        assertThat(pdf).isNotEmpty();

        // Public verification by QR code needs no session.
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .get("/api/receipts/verify/" + verificationCode))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.receiptNumber").value(receiptNumber));
    }

    @Test
    void doesNotIssueAReceiptBeforeSuccess() throws Exception {
        User user = data.createUser();
        PaymentIntent pending = new PaymentIntent();
        pending.setUserId(user.getId());
        pending.setAmountMinor(100);
        pending.setCurrency("USD");
        pending.setPaymentMethod("CARD");
        pending.setPurpose("BOOKING");
        pending.setStatus(PaymentIntentStatus.PROCESSING);
        pending.setProviderName("stripe");
        pending.setIdempotencyKey("pending-" + System.nanoTime());
        PaymentIntent saved = intentRepository.save(pending);

        mockMvc.perform(
                        org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                                .get("/api/receipts/payment-intents/" + saved.getId()).with(as(user)))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isConflict());
    }

    @Test
    void exposesRatesAndRwfQuote() throws Exception {
        User user = data.createUser();
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .get("/api/currency/rates").with(as(user)))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$[?(@.currency=='USD')]").exists());

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .get("/api/currency/quote").param("currency", "USD").param("amountMinor", "100").with(as(user)))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.baseAmountMinor").value(1300))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.baseCurrency").value("RWF"));
    }

    private PaymentIntent issueSucceeded(User user) {
        PaymentIntent intent = new PaymentIntent();
        intent.setUserId(user.getId());
        intent.setAmountMinor(100);
        intent.setCurrency("USD");
        intent.setPaymentMethod("CARD");
        intent.setPurpose("BOOKING");
        intent.setStatus(PaymentIntentStatus.SUCCEEDED);
        intent.setProviderName("stripe");
        intent.setIdempotencyKey("ok-" + System.nanoTime());
        return intentRepository.save(intent);
    }
}
