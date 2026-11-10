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
@Table(name = "event_bookings")
public class EventBooking {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "event_id", nullable = false)
    private RoadEvent event;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "brought_friend_id")
    private User broughtFriend;

    @Column(nullable = false)
    private long amountPaid = 0;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private EventBookingStatus status = EventBookingStatus.BOOKED;

    @Column(length = 64)
    private String qrCode;

    @Column(nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column
    private LocalDateTime attendedAt;

    public Long getId() { return id; }
    public RoadEvent getEvent() { return event; }
    public User getUser() { return user; }
    public User getBroughtFriend() { return broughtFriend; }
    public long getAmountPaid() { return amountPaid; }
    public EventBookingStatus getStatus() { return status; }
    public String getQrCode() { return qrCode; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getAttendedAt() { return attendedAt; }

    public void setEvent(RoadEvent event) { this.event = event; }
    public void setUser(User user) { this.user = user; }
    public void setBroughtFriend(User broughtFriend) { this.broughtFriend = broughtFriend; }
    public void setAmountPaid(long amountPaid) { this.amountPaid = amountPaid; }
    public void setStatus(EventBookingStatus status) { this.status = status; }
    public void setQrCode(String qrCode) { this.qrCode = qrCode; }
    public void setAttendedAt(LocalDateTime attendedAt) { this.attendedAt = attendedAt; }
}