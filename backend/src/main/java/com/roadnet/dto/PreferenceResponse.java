package com.roadnet.dto;

import java.util.List;

public class PreferenceResponse {

    private Long preferenceId;
    private List<String> intentions;
    private List<String> geoScopes;
    private String whatBringsYouHere;
    private List<String> interests;
    private List<String> lifestyle;
    private String diasporaLive;
    private String diasporaOrigin;
    private String diasporaConnect;
    private String intercontinentalMode;

    public Long getPreferenceId() {
        return preferenceId;
    }

    public void setPreferenceId(Long preferenceId) {
        this.preferenceId = preferenceId;
    }

    public List<String> getIntentions() {
        return intentions;
    }

    public void setIntentions(List<String> intentions) {
        this.intentions = intentions;
    }

    public List<String> getGeoScopes() {
        return geoScopes;
    }

    public void setGeoScopes(List<String> geoScopes) {
        this.geoScopes = geoScopes;
    }

    public String getWhatBringsYouHere() {
        return whatBringsYouHere;
    }

    public void setWhatBringsYouHere(String whatBringsYouHere) {
        this.whatBringsYouHere = whatBringsYouHere;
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
}