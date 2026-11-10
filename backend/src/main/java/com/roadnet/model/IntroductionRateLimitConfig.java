package com.roadnet.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "introduction_rate_limit_config")
public class IntroductionRateLimitConfig {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 20)
    private String tier;

    @Column(name = "max_per_day", nullable = false)
    private int maxPerDay;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getTier() { return tier; }
    public void setTier(String tier) { this.tier = tier; }
    public int getMaxPerDay() { return maxPerDay; }
    public void setMaxPerDay(int maxPerDay) { this.maxPerDay = maxPerDay; }
}
