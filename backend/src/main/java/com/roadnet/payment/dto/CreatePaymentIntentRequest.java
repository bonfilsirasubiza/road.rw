package com.roadnet.payment.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

/**
 * Client request to create a real payment intent.
 *
 * <p>{@code purpose} drives what happens when the intent succeeds:
 * {@code WALLET_TOPUP} credits the Road Wallet (real-money ledger),
 * {@code SUBSCRIPTION} is recorded as a subscription transaction, etc.
 */
public class CreatePaymentIntentRequest {

    @NotBlank
    @Size(max = 20)
    private String purpose;

    /** Amount in major units (e.g. 12.50 for USD 12.50). */
    @DecimalMin(value = "0.01")
    @Digits(integer = 10, fraction = 2)
    private BigDecimal amount;

    /**
     * Base-currency (RWF) amount the customer is paying. When present the server
     * derives the charged amount in {@code currency} at the current rate and
     * locks it on the intent; {@code amount} is then ignored. This is how the
     * checkout currency step is enforced server-side.
     */
    private Long baseAmountMinor;

    @NotBlank
    @Size(min = 3, max = 3)
    private String currency;

    @Size(max = 20)
    private String paymentMethod = "CARD";

    /** Optional client idempotency key; replayed requests return the same intent. */
    @Size(max = 100)
    private String idempotencyKey;

    @Size(max = 500)
    private String description;

    public String getPurpose() { return purpose; }
    public void setPurpose(String purpose) { this.purpose = purpose; }
    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }
    public Long getBaseAmountMinor() { return baseAmountMinor; }
    public void setBaseAmountMinor(Long baseAmountMinor) { this.baseAmountMinor = baseAmountMinor; }
    public String getCurrency() { return currency; }
    public void setCurrency(String currency) { this.currency = currency; }
    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }
    public String getIdempotencyKey() { return idempotencyKey; }
    public void setIdempotencyKey(String idempotencyKey) { this.idempotencyKey = idempotencyKey; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
}