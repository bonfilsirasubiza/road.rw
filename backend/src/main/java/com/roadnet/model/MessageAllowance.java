package com.roadnet.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "message_allowance")
public class MessageAllowance {

    @Id
    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "messages_sent", nullable = false)
    private int messagesSent;

    /**
     * Start of the current 24h free-message window, or null when the user has
     * never sent one. Paired with {@link #windowCount} to implement
     * "10 messages per 24 hours" rather than "10 messages, ever".
     */
    @Column(name = "window_start")
    private LocalDateTime windowStart;

    /** Messages sent inside the current window; reset when the window expires. */
    @Column(name = "window_count", nullable = false)
    private int windowCount;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public MessageAllowance() {
    }

    public MessageAllowance(Long userId, int messagesSent) {
        this.userId = userId;
        this.messagesSent = messagesSent;
    }

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (createdAt == null) createdAt = now;
        updatedAt = now;
    }

    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public int getMessagesSent() { return messagesSent; }
    public void setMessagesSent(int messagesSent) { this.messagesSent = messagesSent; }
    public LocalDateTime getWindowStart() { return windowStart; }
    public void setWindowStart(LocalDateTime windowStart) { this.windowStart = windowStart; }
    public int getWindowCount() { return windowCount; }
    public void setWindowCount(int windowCount) { this.windowCount = windowCount; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}