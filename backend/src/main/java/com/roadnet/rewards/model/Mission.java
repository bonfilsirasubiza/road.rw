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
@Table(name = "missions")
public class Mission {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 60)
    private String missionKey;

    @Column(nullable = false, length = 120)
    private String title;

    @Column(length = 300)
    private String description;

    @Column(nullable = false)
    private int points;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private MissionType type = MissionType.ONE_TIME;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private MissionStatus status = MissionStatus.ACTIVE;

    public Long getId() { return id; }
    public String getMissionKey() { return missionKey; }
    public String getTitle() { return title; }
    public String getDescription() { return description; }
    public int getPoints() { return points; }
    public MissionType getType() { return type; }
    public MissionStatus getStatus() { return status; }

    public void setId(Long id) { this.id = id; }
    public void setMissionKey(String missionKey) { this.missionKey = missionKey; }
    public void setTitle(String title) { this.title = title; }
    public void setDescription(String description) { this.description = description; }
    public void setPoints(int points) { this.points = points; }
    public void setType(MissionType type) { this.type = type; }
    public void setStatus(MissionStatus status) { this.status = status; }
}