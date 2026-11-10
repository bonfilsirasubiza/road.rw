package com.roadnet.payment.dto;

import com.roadnet.payment.model.PaymentIntent;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class PaymentIntentResponse {

    private Long id;
    private String status;
    private BigDecimal amount;
    private long amountMinor;
    private String currency;
    /** Base (RWF) amount and the FX rate locked on the intent, when charged in another currency. */
    private String baseCurrency;
    private Long baseAmountMinor;
    private BigDecimal fxRate;
    private java.time.LocalDateTime fxLockedAt;
    private String paymentMethod;
    private String providerName;
    private String clientSecret;
    private String idempotencyKey;
    private String purpose;
    private LocalDateTime createdAt;

    public static PaymentIntentResponse from(PaymentIntent intent, int currencyFractionDigits) {
        PaymentIntentResponse response = new PaymentIntentResponse();
        response.setId(intent.getId());
        response.setStatus(intent.getStatus() == null ? null : intent.getStatus().name());
        response.setAmount(BigDecimal.valueOf(intent.getAmountMinor(), currencyFractionDigits));
        response.setAmountMinor(intent.getAmountMinor());
        response.setCurrency(intent.getCurrency());
        response.setBaseCurrency(intent.getBaseCurrency());
        response.setBaseAmountMinor(intent.getBaseAmountMinor());
        response.setFxRate(intent.getFxRate());
        response.setFxLockedAt(intent.getFxLockedAt());
        response.setPaymentMethod(intent.getPaymentMethod());
        response.setProviderName(intent.getProviderName());
        response.setClientSecret(intent.getClientSecret());
        response.setIdempotencyKey(intent.getIdempotencyKey());
        response.setPurpose(intent.getPurpose() != null
                ? intent.getPurpose() : null);
        response.setCreatedAt(intent.getCreatedAt());
        return response;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }
    public long getAmountMinor() { return amountMinor; }
    public void setAmountMinor(long amountMinor) { this.amountMinor = amountMinor; }
    public String getCurrency() { return currency; }
    public void setCurrency(String currency) { this.currency = currency; }
    public String getBaseCurrency() { return baseCurrency; }
    public void setBaseCurrency(String baseCurrency) { this.baseCurrency = baseCurrency; }
    public Long getBaseAmountMinor() { return baseAmountMinor; }
    public void setBaseAmountMinor(Long baseAmountMinor) { this.baseAmountMinor = baseAmountMinor; }
    public BigDecimal getFxRate() { return fxRate; }
    public void setFxRate(BigDecimal fxRate) { this.fxRate = fxRate; }
    public java.time.LocalDateTime getFxLockedAt() { return fxLockedAt; }
    public void setFxLockedAt(java.time.LocalDateTime fxLockedAt) { this.fxLockedAt = fxLockedAt; }
    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }
    public String getProviderName() { return providerName; }
    public void setProviderName(String providerName) { this.providerName = providerName; }
    public String getClientSecret() { return clientSecret; }
    public void setClientSecret(String clientSecret) { this.clientSecret = clientSecret; }
    public String getIdempotencyKey() { return idempotencyKey; }
    public void setIdempotencyKey(String idempotencyKey) { this.idempotencyKey = idempotencyKey; }
    public String getPurpose() { return purpose; }
    public void setPurpose(String purpose) { this.purpose = purpose; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}