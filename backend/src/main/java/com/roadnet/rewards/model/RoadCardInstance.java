package com.roadnet.rewards.model;

import com.roadnet.model.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "road_card_instances")
public class RoadCardInstance {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "card_id", nullable = false)
    private RoadCard card;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sender_id", nullable = false)
    private User sender;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "recipient_id", nullable = false)
    private User recipient;

    @Column(length = 1000)
    private String message;

    @Column(nullable = false)
    private long amount;

    @Column(nullable = false)
    private long platformFee = 0;

    @Column(nullable = false)
    private long netAmount = 0;

    @Column(nullable = false, length = 10)
    private String currency = "RWF";

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private CardInstanceStatus status = CardInstanceStatus.SENT;

    @Column(nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column
    private LocalDateTime acceptedAt;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public RoadCard getCard() { return card; }
    public User getSender() { return sender; }
    public User getRecipient() { return recipient; }
    public String getMessage() { return message; }
    public long getAmount() { return amount; }
    public String getCurrency() { return currency; }
    public CardInstanceStatus getStatus() { return status; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getAcceptedAt() { return acceptedAt; }
    public long getPlatformFee() { return platformFee; }
    public void setPlatformFee(long platformFee) { this.platformFee = platformFee; }
    public long getNetAmount() { return netAmount; }
    public void setNetAmount(long netAmount) { this.netAmount = netAmount; }

    public void setCard(RoadCard card) { this.card = card; }
    public void setSender(User sender) { this.sender = sender; }
    public void setRecipient(User recipient) { this.recipient = recipient; }
    public void setMessage(String message) { this.message = message; }
    public void setAmount(long amount) { this.amount = amount; }
    public void setCurrency(String currency) { this.currency = currency; }
    public void setStatus(CardInstanceStatus status) { this.status = status; }
    public void setAcceptedAt(LocalDateTime acceptedAt) { this.acceptedAt = acceptedAt; }
}