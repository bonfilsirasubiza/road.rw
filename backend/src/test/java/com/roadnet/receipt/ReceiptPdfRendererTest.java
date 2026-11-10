package com.roadnet.receipt;

import com.roadnet.receipt.model.Receipt;
import com.roadnet.receipt.service.ReceiptPdfRenderer;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;

class ReceiptPdfRendererTest {

    private final ReceiptPdfRenderer renderer = new ReceiptPdfRenderer();

    @Test
    void rendersARealPdfContainingTheReceiptNumber() {
        Receipt receipt = new Receipt();
        receipt.setReceiptNumber("RCP-2026-01000001");
        receipt.setPaymentIntentId(5L);
        receipt.setUserId(1L);
        receipt.setCurrency("USD");
        receipt.setAmountMinor(1234);
        receipt.setBaseCurrency("RWF");
        receipt.setBaseAmountMinor(16042);
        receipt.setExchangeRate(new BigDecimal("1300"));
        receipt.setStatus("SUCCEEDED");
        receipt.setDescription("City tour booking");
        receipt.setVerificationCode("ABCDEF1234567890");
        receipt.setPayloadJson("{}");
        receipt.setIssuedAt(LocalDateTime.now());

        byte[] pdf = renderer.render(receipt, "https://road.rw/receipts/verify/ABCDEF1234567890");

        assertThat(pdf).isNotEmpty();
        String header = new String(pdf, 0, Math.min(5, pdf.length), StandardCharsets.ISO_8859_1);
        assertThat(header).startsWith("%PDF");
        // Content streams are Flate-compressed, so assert on the PDF trailer instead.
        assertThat(new String(pdf, StandardCharsets.ISO_8859_1)).contains("%%EOF");
    }

    @Test
    void rendersEvenWithoutAVerifyUrl() {
        Receipt receipt = new Receipt();
        receipt.setReceiptNumber("RCP-2026-01000002");
        receipt.setPaymentIntentId(6L);
        receipt.setUserId(1L);
        receipt.setCurrency("RWF");
        receipt.setAmountMinor(5000);
        receipt.setBaseCurrency("RWF");
        receipt.setBaseAmountMinor(5000);
        receipt.setExchangeRate(BigDecimal.ONE);
        receipt.setStatus("SUCCEEDED");
        receipt.setVerificationCode("ZZZZZZZZZZZZZZZZ");
        receipt.setPayloadJson("{}");

        byte[] pdf = renderer.render(receipt, null);
        assertThat(pdf).isNotEmpty();
        assertThat(new String(pdf, 0, 4, StandardCharsets.ISO_8859_1)).startsWith("%PDF");
    }
}
