package com.roadnet.model;

import com.roadnet.model.enums.ConnectionClosureStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

/**
 * A mutual "divorce" request between two connected members.
 *
 * <p>Unlike the safety {@code unmatch} action — which is a unilateral,
 * immediate safety measure — closing a connection normally requires the peer's
 * approval. While a request is pending the conversation is forced read-only so
 * neither side can change the tone of the relationship before the other person
 * has been given the chance to respond.
 *
 * <p>Either side may attach an optional, non-mandatory reason. When the
 * recipient prefers to talk it out, the chat is reopened and the request is
 * marked {@code CHAT_SUGGESTED} so the transcript keeps a record of the offer.
 */
@Entity
@Table(name = "connection_closure_requests",
        indexes = @Index(name = "idx_closure_connection", columnList = "connectionId"))
public class ConnectionClosureRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long connectionId;

    @Column(nullable = false)
    private Long requesterId;

    @Column(nullable = false)
    private Long recipientId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private ConnectionClosureStatus status = ConnectionClosureStatus.PENDING;

    @Column(columnDefinition = "TEXT")
    private String reason;

    /** True when the recipient asked to talk before the connection is closed. */
    @Column(nullable = false)
    private boolean chatSuggested = false;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    private LocalDateTime respondedAt;

    /** Set once the connection is actually closed. */
    private LocalDateTime closedAt;

    public ConnectionClosureRequest() {
    }

    public ConnectionClosureRequest(Long connectionId, Long requesterId, Long recipientId, String reason) {
        this.connectionId = connectionId;
        this.requesterId = requesterId;
        this.recipientId = recipientId;
        this.reason = reason;
    }

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }

    public boolean isPending() {
        return status == ConnectionClosureStatus.PENDING;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getConnectionId() {
        return connectionId;
    }

    public void setConnectionId(Long connectionId) {
        this.connectionId = connectionId;
    }

    public Long getRequesterId() {
        return requesterId;
    }

    public void setRequesterId(Long requesterId) {
        this.requesterId = requesterId;
    }

    public Long getRecipientId() {
        return recipientId;
    }

    public void setRecipientId(Long recipientId) {
        this.recipientId = recipientId;
    }

    public ConnectionClosureStatus getStatus() {
        return status;
    }

    public void setStatus(ConnectionClosureStatus status) {
        this.status = status;
    }

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }

    public boolean isChatSuggested() {
        return chatSuggested;
    }

    public void setChatSuggested(boolean chatSuggested) {
        this.chatSuggested = chatSuggested;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getRespondedAt() {
        return respondedAt;
    }

    public void setRespondedAt(LocalDateTime respondedAt) {
        this.respondedAt = respondedAt;
    }

    public LocalDateTime getClosedAt() {
        return closedAt;
    }

    public void setClosedAt(LocalDateTime closedAt) {
        this.closedAt = closedAt;
    }
}
