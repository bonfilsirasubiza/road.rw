package com.roadnet.dto;

public class ProfileResponse {

    private UserResponse user;
    private PreferenceResponse preference;

    public ProfileResponse() {
    }

    public ProfileResponse(UserResponse user, PreferenceResponse preference) {
        this.user = user;
        this.preference = preference;
    }

    public UserResponse getUser() {
        return user;
    }

    public void setUser(UserResponse user) {
        this.user = user;
    }

    public PreferenceResponse getPreference() {
        return preference;
    }

    public void setPreference(PreferenceResponse preference) {
        this.preference = preference;
    }
}