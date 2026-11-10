package com.roadnet.dto;

import com.roadnet.model.FriendRequest;
import com.roadnet.model.IntroductionRequest;
import com.roadnet.model.User;

public class IntroductionResponse {
    private Long id;
    private Long senderId;
    private String senderName;
    private String senderProfileImage;
    private Long recipientId;
    private String recipientName;
    private String recipientProfileImage;
    private String message;
    private String status;
    private String createdAt;
    private String expiresAt;
    private Integer daysRemaining;
    private Long connectionId;

    public IntroductionResponse() {}

    public static IntroductionResponse from(IntroductionRequest req,
                                             String senderName, String senderImage,
                                             String recipientName, String recipientImage) {
        IntroductionResponse resp = new IntroductionResponse();
        resp.id = req.getId();
        resp.senderId = req.getSenderId();
        resp.senderName = senderName;
        resp.senderProfileImage = senderImage;
        resp.recipientId = req.getRecipientId();
        resp.recipientName = recipientName;
        resp.recipientProfileImage = recipientImage;
        resp.message = req.getMessage();
        resp.status = req.getStatus().name();
        resp.createdAt = req.getCreatedAt() != null ? req.getCreatedAt().toString() : null;
        resp.expiresAt = req.getExpiresAt() != null ? req.getExpiresAt().toString() : null;
        resp.daysRemaining = req.getExpiresAt() == null ? null
                : (int) java.time.Duration.between(java.time.LocalDateTime.now(), req.getExpiresAt()).toDays();
        resp.connectionId = req.getConnectionId();
        return resp;
    }

    /**
     * A friend request uses the same wire shape as an introduction so the client
     * can render both request kinds with one component.
     */
    public static IntroductionResponse fromFriendRequest(FriendRequest req,
                                                         User sender, User recipient) {
        IntroductionResponse resp = new IntroductionResponse();
        resp.id = req.getId();
        resp.senderId = req.getSenderId();
        resp.senderName = sender != null ? sender.getDisplayName() : "Unknown";
        resp.senderProfileImage = sender != null ? sender.getProfileImage() : null;
        resp.recipientId = req.getRecipientId();
        resp.recipientName = recipient != null ? recipient.getDisplayName() : "Unknown";
        resp.recipientProfileImage = recipient != null ? recipient.getProfileImage() : null;
        resp.message = req.getMessage();
        resp.status = req.getStatus().name();
        resp.createdAt = req.getCreatedAt() != null ? req.getCreatedAt().toString() : null;
        resp.expiresAt = req.getExpiresAt() != null ? req.getExpiresAt().toString() : null;
        resp.daysRemaining = req.getExpiresAt() == null ? null
                : (int) java.time.Duration.between(java.time.LocalDateTime.now(), req.getExpiresAt()).toDays();
        resp.connectionId = req.getConnectionId();
        return resp;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getSenderId() { return senderId; }
    public void setSenderId(Long senderId) { this.senderId = senderId; }
    public String getSenderName() { return senderName; }
    public void setSenderName(String senderName) { this.senderName = senderName; }
    public String getSenderProfileImage() { return senderProfileImage; }
    public void setSenderProfileImage(String senderProfileImage) { this.senderProfileImage = senderProfileImage; }
    public Long getRecipientId() { return recipientId; }
    public void setRecipientId(Long recipientId) { this.recipientId = recipientId; }
    public String getRecipientName() { return recipientName; }
    public void setRecipientName(String recipientName) { this.recipientName = recipientName; }
    public String getRecipientProfileImage() { return recipientProfileImage; }
    public void setRecipientProfileImage(String recipientProfileImage) { this.recipientProfileImage = recipientProfileImage; }
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }
    public String getExpiresAt() { return expiresAt; }
    public void setExpiresAt(String expiresAt) { this.expiresAt = expiresAt; }
    public Integer getDaysRemaining() { return daysRemaining; }
    public void setDaysRemaining(Integer daysRemaining) { this.daysRemaining = daysRemaining; }
    public Long getConnectionId() { return connectionId; }
    public void setConnectionId(Long connectionId) { this.connectionId = connectionId; }
}
