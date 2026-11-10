package com.roadnet.receipt.service;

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
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Issues and serves immutable receipts. A receipt is created exactly once per
 * successful payment intent; concurrent requests converge on the same row via
 * the {@code uq_receipts_intent} constraint, so a given payment can never mint
 * two receipts or two receipt numbers.
 */
@Service
public class ReceiptService {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final char[] HEX = "0123456789ABCDEF".toCharArray();

    private final ReceiptRepository receiptRepository;
    private final PaymentIntentRepository intentRepository;
    private final CurrencyRateService currencyRateService;
    private final ReceiptPdfRenderer pdfRenderer;
    private final ObjectMapper objectMapper;
    private final String verifyBaseUrl;

    public ReceiptService(ReceiptRepository receiptRepository,
                          PaymentIntentRepository intentRepository,
                          CurrencyRateService currencyRateService,
                          ReceiptPdfRenderer pdfRenderer,
                          ObjectMapper objectMapper,
                          @Value("${roadnet.receipt.verify-base-url:https://road.rw/receipts}") String verifyBaseUrl) {
        this.receiptRepository = receiptRepository;
        this.intentRepository = intentRepository;
        this.currencyRateService = currencyRateService;
        this.pdfRenderer = pdfRenderer;
        this.objectMapper = objectMapper;
        this.verifyBaseUrl = verifyBaseUrl;
    }

    public String verifyBaseUrl() {
        return verifyBaseUrl;
    }

    /** Returns the existing receipt for an intent, or issues it now. Idempotent. */
    @Transactional
    public Receipt getOrCreateForIntent(User user, Long intentId) {
        PaymentIntent intent = intentRepository.findById(intentId)
                .orElseThrow(() -> new ApiException("Payment intent not found", HttpStatus.NOT_FOUND));
        assertCanAccess(user, intent.getUserId());

        Receipt existing = receiptRepository.findByPaymentIntentId(intentId).orElse(null);
        if (existing != null) {
            return existing;
        }
        if (intent.getStatus() != PaymentIntentStatus.SUCCEEDED) {
            throw new ApiException("A receipt can only be issued for a successful payment",
                    HttpStatus.CONFLICT);
        }
        try {
            return receiptRepository.save(build(intent));
        } catch (DataIntegrityViolationException race) {
            return receiptRepository.findByPaymentIntentId(intentId)
                    .orElseThrow(() -> new ApiException("Receipt could not be issued", HttpStatus.CONFLICT));
        }
    }

    @Transactional(readOnly = true)
    public Receipt getByNumber(User user, String receiptNumber) {
        Receipt receipt = receiptRepository.findByReceiptNumber(receiptNumber)
                .orElseThrow(() -> new ApiException("Receipt not found", HttpStatus.NOT_FOUND));
        assertCanAccess(user, receipt.getUserId());
        return receipt;
    }

    /** Public verification by opaque code; no ownership check (codes are unguessable). */
    @Transactional(readOnly = true)
    public Receipt verifyByCode(String code) {
        return receiptRepository.findByVerificationCode(code)
                .orElseThrow(() -> new ApiException("Receipt not found", HttpStatus.NOT_FOUND));
    }

    @Transactional(readOnly = true)
    public Page<Receipt> listMine(Long userId, int page, int size) {
        return receiptRepository.findByUserId(userId,
                PageRequest.of(Math.max(0, page), Math.min(100, size)));
    }

    @Transactional(readOnly = true)
    public byte[] renderPdf(Receipt receipt) {
        String url = verifyBaseUrl == null || verifyBaseUrl.isBlank()
                ? null : verifyBaseUrl + "/verify/" + receipt.getVerificationCode();
        return pdfRenderer.render(receipt, url);
    }

    private Receipt build(PaymentIntent intent) {
        long baseAmountMinor;
        BigDecimal exchangeRate;
        if (intent.getBaseAmountMinor() != null && intent.getFxRate() != null) {
            baseAmountMinor = intent.getBaseAmountMinor();
            exchangeRate = intent.getFxRate();
        } else {
            baseAmountMinor = currencyRateService.toBaseMinor(intent.getCurrency(), intent.getAmountMinor());
            exchangeRate = currencyRateService.snapshot(intent.getCurrency()).rate();
        }

        Receipt receipt = new Receipt();
        receipt.setReceiptNumber(nextNumber());
        receipt.setPaymentIntentId(intent.getId());
        receipt.setUserId(intent.getUserId());
        receipt.setCurrency(intent.getCurrency().toUpperCase());
        receipt.setAmountMinor(intent.getAmountMinor());
        receipt.setBaseCurrency(intent.getBaseCurrency() != null
                ? intent.getBaseCurrency() : CurrencyRateService.BASE_CURRENCY);
        receipt.setBaseAmountMinor(baseAmountMinor);
        receipt.setExchangeRate(exchangeRate);
        receipt.setStatus(intent.getStatus().name());
        receipt.setDescription(intent.getDescription());
        receipt.setVerificationCode(randomCode());
        receipt.setIssuedAt(LocalDateTime.now());
        receipt.setPayloadJson(payload(intent));
        return receipt;
    }

    private String payload(PaymentIntent intent) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("paymentIntentId", intent.getId());
        map.put("purpose", intent.getPurpose());
        map.put("provider", intent.getProviderName());
        map.put("providerPaymentId", intent.getProviderPaymentId());
        map.put("currency", intent.getCurrency());
        map.put("amountMinor", intent.getAmountMinor());
        map.put("paymentMethod", intent.getPaymentMethod());
        map.put("description", intent.getDescription());
        try {
            return objectMapper.writeValueAsString(map);
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to serialize receipt payload", ex);
        }
    }

    private String nextNumber() {
        Long seq = receiptRepository.nextReceiptSeq();
        long value = seq == null ? System.currentTimeMillis() : seq;
        return "RCP-" + java.time.Year.now() + "-" + String.format("%07d", value);
    }

    private String randomCode() {
        byte[] bytes = new byte[8];
        RANDOM.nextBytes(bytes);
        StringBuilder sb = new StringBuilder(16);
        for (byte b : bytes) {
            sb.append(HEX[(b >> 4) & 0xF]).append(HEX[b & 0xF]);
        }
        return "V-" + java.time.Year.now() + "-" + sb;
    }

    private void assertCanAccess(User user, Long ownerId) {
        if (user == null) {
            throw new ApiException("Not authenticated", HttpStatus.UNAUTHORIZED);
        }
        if (!user.getId().equals(ownerId) && user.getRole() == Role.USER) {
            throw new ApiException("Not allowed to access this receipt", HttpStatus.FORBIDDEN);
        }
    }
}
