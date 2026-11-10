package com.roadnet.payment.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import java.time.LocalDateTime;

/**
 * Origin events delivered by the payment provider (e.g. Stripe webhooks).
 *
 * <p>Every inbound webhook is persisted <em>before</em> any reconciliation
 * logic runs, so the system is idempotent: replaying the same provider event
 * id is a no-op even if the previous processing attempt crashed.
 */
@Entity
@Table(name = "payment_events",
        uniqueConstraints = @UniqueConstraint(name = "uk_payment_events_provider_event", columnNames = "provider_event_id"))
public class PaymentEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "payment_intent_id")
    private Long paymentIntentId;

    @Column(name = "provider_event_id", nullable = false, length = 200)
    private String providerEventId;

    @Column(name = "provider_payment_id", length = 100)
    private String providerPaymentId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private PaymentEventType type;

    @Column(name = "signature_valid", nullable = false)
    private boolean signatureValid;

    @Column(name = "payload_json", columnDefinition = "text")
    private String payloadJson;

    @Column(nullable = false)
    private boolean processed;

    @Column(name = "processed_at")
    private LocalDateTime processedAt;

    @Column(name = "processing_error", length = 500)
    private String processingError;

    @Column(name = "received_at", nullable = false, updatable = false)
    private LocalDateTime receivedAt = LocalDateTime.now();

    public Long getId() { return id; }
    public Long getPaymentIntentId() { return paymentIntentId; }
    public void setPaymentIntentId(Long paymentIntentId) { this.paymentIntentId = paymentIntentId; }
    public String getProviderEventId() { return providerEventId; }
    public void setProviderEventId(String providerEventId) { this.providerEventId = providerEventId; }
    public String getProviderPaymentId() { return providerPaymentId; }
    public void setProviderPaymentId(String providerPaymentId) { this.providerPaymentId = providerPaymentId; }
    public PaymentEventType getType() { return type; }
    public void setType(PaymentEventType type) { this.type = type; }
    public boolean isSignatureValid() { return signatureValid; }
    public void setSignatureValid(boolean signatureValid) { this.signatureValid = signatureValid; }
    public String getPayloadJson() { return payloadJson; }
    public void setPayloadJson(String payloadJson) { this.payloadJson = payloadJson; }
    public boolean isProcessed() { return processed; }
    public void setProcessed(boolean processed) { this.processed = processed; }
    public LocalDateTime getProcessedAt() { return processedAt; }
    public void setProcessedAt(LocalDateTime processedAt) { this.processedAt = processedAt; }
    public String getProcessingError() { return processingError; }
    public void setProcessingError(String processingError) { this.processingError = processingError; }
    public LocalDateTime getReceivedAt() { return receivedAt; }
}