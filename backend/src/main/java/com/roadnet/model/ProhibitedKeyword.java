package com.roadnet.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "prohibited_keywords")
public class ProhibitedKeyword {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 120)
    private String keyword;

    @Column(nullable = false)
    private Boolean active = true;

    public ProhibitedKeyword() {}
    public ProhibitedKeyword(String keyword) { this.keyword = keyword; }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getKeyword() { return keyword; }
    public void setKeyword(String keyword) { this.keyword = keyword; }
    public Boolean getActive() { return active; }
    public void setActive(Boolean active) { this.active = active; }
}
