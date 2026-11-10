package com.roadnet.receipt.dto;

import com.roadnet.payment.service.PaymentGatewayService;
import com.roadnet.receipt.model.Receipt;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class ReceiptResponse {

    private String receiptNumber;
    private Long paymentIntentId;
    private String currency;
    private long amountMinor;
    private BigDecimal amount;
    private String baseCurrency;
    private long baseAmountMinor;
    private BigDecimal exchangeRate;
    private String status;
    private String description;
    private String verificationCode;
    private String verifyUrl;
    private LocalDateTime issuedAt;

    public static ReceiptResponse from(Receipt receipt, String verifyBaseUrl) {
        ReceiptResponse r = new ReceiptResponse();
        r.receiptNumber = receipt.getReceiptNumber();
        r.paymentIntentId = receipt.getPaymentIntentId();
        r.currency = receipt.getCurrency();
        r.amountMinor = receipt.getAmountMinor();
        r.amount = BigDecimal.valueOf(receipt.getAmountMinor(),
                PaymentGatewayService.fractionDigits(receipt.getCurrency()));
        r.baseCurrency = receipt.getBaseCurrency();
        r.baseAmountMinor = receipt.getBaseAmountMinor();
        r.exchangeRate = receipt.getExchangeRate();
        r.status = receipt.getStatus();
        r.description = receipt.getDescription();
        r.verificationCode = receipt.getVerificationCode();
        r.verifyUrl = verifyBaseUrl == null || verifyBaseUrl.isBlank()
                ? null : verifyBaseUrl + "/" + receipt.getVerificationCode();
        r.issuedAt = receipt.getIssuedAt();
        return r;
    }

    public String getReceiptNumber() { return receiptNumber; }
    public Long getPaymentIntentId() { return paymentIntentId; }
    public String getCurrency() { return currency; }
    public long getAmountMinor() { return amountMinor; }
    public BigDecimal getAmount() { return amount; }
    public String getBaseCurrency() { return baseCurrency; }
    public long getBaseAmountMinor() { return baseAmountMinor; }
    public BigDecimal getExchangeRate() { return exchangeRate; }
    public String getStatus() { return status; }
    public String getDescription() { return description; }
    public String getVerificationCode() { return verificationCode; }
    public String getVerifyUrl() { return verifyUrl; }
    public LocalDateTime getIssuedAt() { return issuedAt; }
}
