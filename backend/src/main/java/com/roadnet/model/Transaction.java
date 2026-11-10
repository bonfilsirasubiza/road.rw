package com.roadnet.model;

import com.roadnet.model.enums.TransactionMethod;
import com.roadnet.model.enums.TransactionStatus;
import com.roadnet.model.enums.TransactionType;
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

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * One row in the append-only wallet ledger.
 *
 * <p>There are no update/delete endpoints for members: rows are only ever moved
 * forward through {@code PENDING -> COMPLETED | FAILED}. That is what makes the
 * balance reconstructible — {@code SUM(completed deposits) - SUM(completed and
 * pending withdrawals)} — and why a replayed webhook can be recognised instead
 * of double-applied.
 *
 * <p>{@code providerRef} and {@code idempotencyKey} are unique. They are the two
 * places where money could otherwise be duplicated: a provider that retries its
 * callback, and a member who double-taps Withdraw.
 */
@Entity
@Table(name = "transactions")
public class Transaction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "txn_ref", nullable = false, unique = true, length = 30)
    private String txnRef;

    @Column(name = "booking_id")
    private Long bookingId;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    /** Links to the external payment intent that produced this transaction. */
    @Column(name = "payment_intent_id")
    private Long paymentIntentId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private TransactionType type;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TransactionMethod method;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TransactionStatus status;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false, length = 3)
    private String currency = "USD";

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    /**
     * The provider's own reference for this movement (charge id, payout id).
     * Unique: a provider that sends the same callback twice is recognised and
     * answered 200 without crediting a second time.
     */
    @Column(name = "provider_ref", unique = true, length = 120)
    private String providerRef;

    /**
     * Client-supplied key that makes a create request safe to retry. Unique: a
     * repeated Withdraw click returns the original transaction instead of
     * reserving the funds twice.
     */
    @Column(name = "idempotency_key", unique = true, length = 120)
    private String idempotencyKey;

    /** Destination number for mobile money, or null for card deposits. */
    @Column(name = "phone", length = 40)
    private String phone;

    /** Member-facing label, e.g. "Gold subscription". */
    @Column(name = "note", length = 255)
    private String note;

    public Transaction() {}

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (createdAt == null) {
            createdAt = now;
        }
        if (updatedAt == null) {
            updatedAt = now;
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getTxnRef() { return txnRef; }
    public void setTxnRef(String txnRef) { this.txnRef = txnRef; }
    public Long getBookingId() { return bookingId; }
    public void setBookingId(Long bookingId) { this.bookingId = bookingId; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public Long getPaymentIntentId() { return paymentIntentId; }
    public void setPaymentIntentId(Long paymentIntentId) { this.paymentIntentId = paymentIntentId; }
    public TransactionType getType() { return type; }
    public void setType(TransactionType type) { this.type = type; }
    public TransactionMethod getMethod() { return method; }
    public void setMethod(TransactionMethod method) { this.method = method; }
    public TransactionStatus getStatus() { return status; }
    public void setStatus(TransactionStatus status) { this.status = status; }
    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }
    public String getCurrency() { return currency; }
    public void setCurrency(String currency) { this.currency = currency; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
    public String getProviderRef() { return providerRef; }
    public void setProviderRef(String providerRef) { this.providerRef = providerRef; }
    public String getIdempotencyKey() { return idempotencyKey; }
    public void setIdempotencyKey(String idempotencyKey) { this.idempotencyKey = idempotencyKey; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
}
