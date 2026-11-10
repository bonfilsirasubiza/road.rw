package com.roadnet.rewards.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "road_cards")
public class RoadCard {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 60)
    private String cardKey;

    @Column(nullable = false, length = 120)
    private String title;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private CardCategory category;

    @Column(length = 500)
    private String description;

    @Column(nullable = false)
    private long denomination;

    @Column(nullable = false, length = 10)
    private String currency = "RWF";

    @Column(length = 60)
    private String appliesTo;

    @Column(nullable = false)
    private int durationMonths = 0;

    @Column(nullable = false)
    private boolean limitedEdition = false;

    @Column(nullable = false)
    private int totalIssue = 0;

    @Column(nullable = false)
    private boolean active = true;

    public Long getId() { return id; }
    public String getCardKey() { return cardKey; }
    public String getTitle() { return title; }
    public CardCategory getCategory() { return category; }
    public String getDescription() { return description; }
    public long getDenomination() { return denomination; }
    public String getCurrency() { return currency; }
    public String getAppliesTo() { return appliesTo; }
    public int getDurationMonths() { return durationMonths; }
    public boolean isLimitedEdition() { return limitedEdition; }
    public int getTotalIssue() { return totalIssue; }
    public boolean isActive() { return active; }

    public void setId(Long id) { this.id = id; }
    public void setCardKey(String cardKey) { this.cardKey = cardKey; }
    public void setTitle(String title) { this.title = title; }
    public void setCategory(CardCategory category) { this.category = category; }
    public void setDescription(String description) { this.description = description; }
    public void setDenomination(long denomination) { this.denomination = denomination; }
    public void setCurrency(String currency) { this.currency = currency; }
    public void setAppliesTo(String appliesTo) { this.appliesTo = appliesTo; }
    public void setDurationMonths(int durationMonths) { this.durationMonths = durationMonths; }
    public void setLimitedEdition(boolean limitedEdition) { this.limitedEdition = limitedEdition; }
    public void setTotalIssue(int totalIssue) { this.totalIssue = totalIssue; }
    public void setActive(boolean active) { this.active = active; }
}