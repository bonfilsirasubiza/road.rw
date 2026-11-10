package com.roadnet.model;

import com.roadnet.model.enums.RequestStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import java.time.LocalDateTime;

/**
 * A direct "add friend" handshake between two members.
 *
 * <p>This is deliberately separate from {@link IntroductionRequest}: an
 * introduction is a mediated introduction through the Discover surface, while a
 * friend request is a person the member already knows and wants to chat with
 * directly. A friend request is a request to <em>start</em> a conversation, so
 * acceptance creates a {@link Connection} and therefore a chat thread.
 *
 * <p>Like introductions, unanswered friend requests expire after 7 days so the
 * pending list cannot accumulate indefinitely.
 *
 * <p>One row per (sender, recipient) pair for the lifetime of the pair: the
 * database constraint enforces a single row, so re-asking after a decline,
 * cancellation or expiry REOPENS the existing row rather than inserting a second
 * one. See {@code FriendService.sendFriendRequest}.
 */
@Entity
@Table(name = "friend_requests", uniqueConstraints = {
        // Physical column names, not the camelCase property names: this
        // annotation has to match what the migration created, or a schema
        // export under ddl-auto=update emits DDL that fails to apply.
        @UniqueConstraint(name = "uk_friend_request_pair", columnNames = {"sender_id", "recipient_id"})
})
public class FriendRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long senderId;

    @Column(nullable = false)
    private Long recipientId;

    @Column(columnDefinition = "TEXT")
    private String message;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private RequestStatus status = RequestStatus.PENDING;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(nullable = false)
    private LocalDateTime expiresAt;

    private LocalDateTime respondedAt;

    /** Set when the friendship was converted into a live connection. */
    private Long connectionId;

    public FriendRequest() {
    }

    public FriendRequest(Long senderId, Long recipientId, String message, LocalDateTime expiresAt) {
        this.senderId = senderId;
        this.recipientId = recipientId;
        this.message = message;
        this.expiresAt = expiresAt;
    }

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (expiresAt == null) {
            expiresAt = createdAt.plusDays(7);
        }
    }

    public boolean isPending() {
        return status == RequestStatus.PENDING;
    }

    /**
     * Returns a closed request to PENDING with a fresh expiry window.
     *
     * <p>The pair is unique in the database, so a member who was declined, who
     * cancelled, or whose request expired must REOPEN the same row instead of
     * inserting another one — a second insert fails the constraint and surfaces
     * as a 500 rather than as the "send a new one" the product copy promises.
     *
     * <p>{@code connectionId} is cleared because it belongs to the attempt that
     * was closed: reopening after a decline must not make the thread look
     * connected, and the id would otherwise leak across attempts.
     */
    public void reopen(String message, LocalDateTime newExpiry) {
        this.status = RequestStatus.PENDING;
        if (message != null && !message.isBlank()) {
            this.message = message;
        }
        this.expiresAt = newExpiry;
        this.respondedAt = null;
        this.connectionId = null;
    }

    public boolean isExpired(LocalDateTime now) {
        return status == RequestStatus.PENDING && expiresAt != null && !expiresAt.isAfter(now);
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getSenderId() {
        return senderId;
    }

    public void setSenderId(Long senderId) {
        this.senderId = senderId;
    }

    public Long getRecipientId() {
        return recipientId;
    }

    public void setRecipientId(Long recipientId) {
        this.recipientId = recipientId;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public RequestStatus getStatus() {
        return status;
    }

    public void setStatus(RequestStatus status) {
        this.status = status;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getExpiresAt() {
        return expiresAt;
    }

    public void setExpiresAt(LocalDateTime expiresAt) {
        this.expiresAt = expiresAt;
    }

    public LocalDateTime getRespondedAt() {
        return respondedAt;
    }

    public void setRespondedAt(LocalDateTime respondedAt) {
        this.respondedAt = respondedAt;
    }

    public Long getConnectionId() {
        return connectionId;
    }

    public void setConnectionId(Long connectionId) {
        this.connectionId = connectionId;
    }
}
