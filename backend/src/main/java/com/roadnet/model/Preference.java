package com.roadnet.model;

import com.roadnet.model.enums.BringYouHere;
import com.roadnet.model.enums.GeoScope;
import com.roadnet.model.enums.Intention;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "preferences")
public class Preference {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private Long userId;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "preference_intentions", joinColumns = @JoinColumn(name = "preference_id"))
    @Enumerated(EnumType.STRING)
    @Column(name = "intention", length = 40)
    private List<Intention> intentions = new ArrayList<>();

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private GeoScope geoScope;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "preference_geo_scopes", joinColumns = @JoinColumn(name = "preference_id"))
    @Enumerated(EnumType.STRING)
    @Column(name = "geo_scope", length = 30)
    private List<GeoScope> geoScopes = new ArrayList<>();

    @Enumerated(EnumType.STRING)
    @Column(length = 50)
    private BringYouHere whatBringsYouHere;

    @Column(length = 100)
    private String diasporaLive;

    @Column(length = 100)
    private String diasporaOrigin;

    @Column(length = 100)
    private String diasporaConnect;

    @Column(length = 50)
    private String intercontinentalMode;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "preference_interests", joinColumns = @JoinColumn(name = "preference_id"))
    @Column(name = "interest", length = 100)
    private List<String> interests = new ArrayList<>();

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "preference_lifestyle", joinColumns = @JoinColumn(name = "preference_id"))
    @Column(name = "lifestyle", length = 100)
    private List<String> lifestyle = new ArrayList<>();

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public List<Intention> getIntentions() {
        return intentions;
    }

    public void setIntentions(List<Intention> intentions) {
        this.intentions = intentions;
    }

    public GeoScope getGeoScope() {
        return geoScope;
    }

    public void setGeoScope(GeoScope geoScope) {
        this.geoScope = geoScope;
    }

    public List<GeoScope> getGeoScopes() {
        return geoScopes;
    }

    public void setGeoScopes(List<GeoScope> geoScopes) {
        this.geoScopes = geoScopes;
    }

    public BringYouHere getWhatBringsYouHere() {
        return whatBringsYouHere;
    }

    public void setWhatBringsYouHere(BringYouHere whatBringsYouHere) {
        this.whatBringsYouHere = whatBringsYouHere;
    }

    public String getDiasporaLive() {
        return diasporaLive;
    }

    public void setDiasporaLive(String diasporaLive) {
        this.diasporaLive = diasporaLive;
    }

    public String getDiasporaOrigin() {
        return diasporaOrigin;
    }

    public void setDiasporaOrigin(String diasporaOrigin) {
        this.diasporaOrigin = diasporaOrigin;
    }

    public String getDiasporaConnect() {
        return diasporaConnect;
    }

    public void setDiasporaConnect(String diasporaConnect) {
        this.diasporaConnect = diasporaConnect;
    }

    public String getIntercontinentalMode() {
        return intercontinentalMode;
    }

    public void setIntercontinentalMode(String intercontinentalMode) {
        this.intercontinentalMode = intercontinentalMode;
    }

    public List<String> getInterests() {
        return interests;
    }

    public void setInterests(List<String> interests) {
        this.interests = interests;
    }

    public List<String> getLifestyle() {
        return lifestyle;
    }

    public void setLifestyle(List<String> lifestyle) {
        this.lifestyle = lifestyle;
    }
}
