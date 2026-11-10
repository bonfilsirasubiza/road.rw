package com.roadnet.payment.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * A charge/authorisation intent created against a real payment provider.
 *
 * <p>This entity represents <strong>real money movement</strong> (an actual
 * payment provider charge) and is deliberately kept structurally separate from
 * the internal Road Wallet (RWF) ledger and from Road Points (non-cash
 * reputation). It is the source of truth for the external payment lifecycle.
 */
@Entity
@Table(name = "payment_intents",
        uniqueConstraints = @UniqueConstraint(name = "uk_payment_intents_idempotency", columnNames = "idempotency_key"))
public class PaymentIntent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** ROAD.rw user who owns this payment intent. */
    @Column(name = "user_id", nullable = false)
    private Long userId;

    /** Amount in the provider's minor units (cents for USD, centimes for RWF). */
    @Column(name = "amount_minor", nullable = false)
    private long amountMinor;

    /** ISO-4217 currency code, uppercase (e.g. "USD", "RWF"). */
    @Column(nullable = false, length = 3)
    private String currency;

    /**
     * Locked FX snapshot, set only when the customer chooses to pay in a
     * currency other than the base. The charge is derived from {@code
     * baseAmountMinor} at {@code fxRate} and never recomputed, so a later rate
     * move cannot change what the customer is charged.
     */
    @Column(name = "base_currency", length = 3)
    private String baseCurrency;

    @Column(name = "base_amount_minor")
    private Long baseAmountMinor;

    @Column(name = "fx_rate", precision = 18, scale = 8)
    private BigDecimal fxRate;

    @Column(name = "fx_locked_at")
    private LocalDateTime fxLockedAt;

    /** Payment method used (CARD, MOBILE_MONEY, BANK…). */
    @Column(nullable = false)
    private String paymentMethod;

    /** Business purpose: WALLET_TOPUP, SUBSCRIPTION, BOOKING, EXPERIENCE. */
    @Column(nullable = false, length = 30)
    private String purpose;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private PaymentIntentStatus status = PaymentIntentStatus.REQUIRES_PAYMENT_METHOD;

    /** Human-readable provider name (e.g. "stripe"). */
    @Column(name = "provider_name", nullable = false, length = 30)
    private String providerName;

    /** Provider-side payment intent id (e.g. "pi_…"). */
    @Column(name = "provider_payment_id", length = 100)
    private String providerPaymentId;

    /** Provider-side client secret returned to the browser for confirmation. */
    @Column(name = "client_secret", length = 500)
    private String clientSecret;

    /** Client-supplied retry key. Unique per intent; replayed keys return the same intent. */
    @Column(name = "idempotency_key", nullable = false, length = 100)
    private String idempotencyKey;

    @Column(length = 500)
    private String description;

    /** Fee charged by the provider, in minor units, once known. */
    @Column(name = "fee_minor")
    private long feeMinor;

    /** Terminal success timestamp (set by webhook reconciliation). */
    @Column(name = "succeeded_at")
    private LocalDateTime succeededAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = createdAt;
        if (status == null) {
            status = PaymentIntentStatus.REQUIRES_PAYMENT_METHOD;
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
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
    public LocalDateTime getFxLockedAt() { return fxLockedAt; }
    public void setFxLockedAt(LocalDateTime fxLockedAt) { this.fxLockedAt = fxLockedAt; }
    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }
    public String getPurpose() { return purpose; }
    public void setPurpose(String purpose) { this.purpose = purpose; }
    public PaymentIntentStatus getStatus() { return status; }
    public void setStatus(PaymentIntentStatus status) { this.status = status; }
    public String getProviderName() { return providerName; }
    public void setProviderName(String providerName) { this.providerName = providerName; }
    public String getProviderPaymentId() { return providerPaymentId; }
    public void setProviderPaymentId(String providerPaymentId) { this.providerPaymentId = providerPaymentId; }
    public String getClientSecret() { return clientSecret; }
    public void setClientSecret(String clientSecret) { this.clientSecret = clientSecret; }
    public String getIdempotencyKey() { return idempotencyKey; }
    public void setIdempotencyKey(String idempotencyKey) { this.idempotencyKey = idempotencyKey; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public long getFeeMinor() { return feeMinor; }
    public void setFeeMinor(long feeMinor) { this.feeMinor = feeMinor; }
    public LocalDateTime getSucceededAt() { return succeededAt; }
    public void setSucceededAt(LocalDateTime succeededAt) { this.succeededAt = succeededAt; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }

    @Column(name = "metadata_json", columnDefinition = "text")
    private String metadataJson;

    public String getMetadataJson() { return metadataJson; }
    public void setMetadataJson(String metadataJson) { this.metadataJson = metadataJson; }
}