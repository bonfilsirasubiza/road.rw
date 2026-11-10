package com.roadnet.rewards.model;

import com.roadnet.model.organization.Organization;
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
@Table(name = "road_events")
public class RoadEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 60)
    private String city;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private EventCategory category;

    @Column(nullable = false, length = 120)
    private String title;

    @Column(length = 1000)
    private String description;

    @Column(length = 120)
    private String hostName;

    @Column(nullable = false)
    private double price;

    @Column(nullable = false)
    private int capacity;

    @Column(nullable = false)
    private LocalDateTime startsAt;

    @Column(nullable = false)
    private LocalDateTime endsAt;

    @Column(length = 200)
    private String venue;

    @Column(length = 200)
    private String address;

    @Column(nullable = false)
    private int pointsAward = 20;

    @Column(length = 200)
    private String challenge;

    @Column(nullable = false, unique = true, length = 64)
    private String qrSecret;

    @Column(nullable = false)
    private boolean active = true;

    /** Subscription-gated event (STRATEGY §15: Premium events — Gold/Platinum, Plus needs status). */
    @Column(nullable = false)
    private boolean premium = false;

    /** Status-gated event (STRATEGY §5: 1,000 points = exclusive experience → Adventurer+). */
    @Column(nullable = false)
    private boolean exclusive = false;

    /** Status-gated event (STRATEGY §5: 2,500 points = Road VIP experience → Influencer+). */
    @Column(nullable = false)
    private boolean vip = false;

    /** Event sponsor (Organization). */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sponsor_id", referencedColumnName = "id")
    private Organization sponsor;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private SponsorLevel sponsorLevel;

    public Long getId() { return id; }
    public String getCity() { return city; }
    public EventCategory getCategory() { return category; }
    public String getTitle() { return title; }
    public String getDescription() { return description; }
    public String getHostName() { return hostName; }
    public double getPrice() { return price; }
    public int getCapacity() { return capacity; }
    public LocalDateTime getStartsAt() { return startsAt; }
    public LocalDateTime getEndsAt() { return endsAt; }
    public String getVenue() { return venue; }
    public String getAddress() { return address; }
    public int getPointsAward() { return pointsAward; }
    public String getChallenge() { return challenge; }
    public String getQrSecret() { return qrSecret; }
    public boolean isActive() { return active; }
    public Organization getSponsor() { return sponsor; }
    public SponsorLevel getSponsorLevel() { return sponsorLevel; }

    public void setId(Long id) { this.id = id; }
    public void setCity(String city) { this.city = city; }
    public void setCategory(EventCategory category) { this.category = category; }
    public void setTitle(String title) { this.title = title; }
    public void setDescription(String description) { this.description = description; }
    public void setHostName(String hostName) { this.hostName = hostName; }
    public void setPrice(double price) { this.price = price; }
    public void setCapacity(int capacity) { this.capacity = capacity; }
    public void setStartsAt(LocalDateTime startsAt) { this.startsAt = startsAt; }
    public void setEndsAt(LocalDateTime endsAt) { this.endsAt = endsAt; }
    public void setVenue(String venue) { this.venue = venue; }
    public void setAddress(String address) { this.address = address; }
    public void setPointsAward(int pointsAward) { this.pointsAward = pointsAward; }
    public void setChallenge(String challenge) { this.challenge = challenge; }
    public void setQrSecret(String qrSecret) { this.qrSecret = qrSecret; }
    public void setActive(boolean active) { this.active = active; }
    public void setPremium(boolean premium) { this.premium = premium; }
    public boolean isPremium() { return premium; }
    public boolean isExclusive() { return exclusive; }
    public void setExclusive(boolean exclusive) { this.exclusive = exclusive; }
    public boolean isVip() { return vip; }
    public void setVip(boolean vip) { this.vip = vip; }
    public void setSponsor(Organization sponsor) { this.sponsor = sponsor; }
    public void setSponsorLevel(SponsorLevel sponsorLevel) { this.sponsorLevel = sponsorLevel; }
}