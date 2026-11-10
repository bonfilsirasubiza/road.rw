package com.roadnet.dto;

import java.time.LocalDateTime;
import java.util.List;

public class UserResponse {

    private Long id;
    private String username;
    private String email;
    private String accountType;
    private String displayName;
    private String dob;
    private String gender;
    private String country;
    private String city;
    private String address;
    private List<String> languages;
    private String maritalStatus;
    private String profession;
    private String bio;
    private String phoneNumber;
    private String profileImage;
    private String backgroundImage;
    private boolean verified;
    private boolean profileCompleted;
    /**
     * The session is running on a temporary password. The client must not treat
     * this account as set up until it is false.
     */
    private boolean mustChangePassword;
    private String role;
    private LocalDateTime createdAt;
    private boolean blueTick;
    /**
     * The member's current plan. The client needs this on /me so tier-aware UI
     * (subscription prompts, upgrade announcements, plan-gated navigation) can
     * decide from real session state instead of guessing or fetching separately.
     */
    private String subscriptionTier;
    /**
     * Whether the member has opted in to the adult-gated Fantasy Centre
     * category. The category stays hidden until a Super Admin enables the
     * feature flag AND the member opts in; this exposes only the member's own
     * choice so Settings can render the toggle accurately.
     */
    private boolean fantasyAdultOptIn;
    /** Member chose paid photo privacy. */
    private boolean photoHidden;
    /** The privacy fee is settled, so the choice is active. */
    private boolean photoHiddenPaid;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getAccountType() {
        return accountType;
    }

    public void setAccountType(String accountType) {
        this.accountType = accountType;
    }

    public String getDisplayName() {
        return displayName;
    }

    public void setDisplayName(String displayName) {
        this.displayName = displayName;
    }

    public String getDob() {
        return dob;
    }

    public void setDob(String dob) {
        this.dob = dob;
    }

    public String getGender() {
        return gender;
    }

    public void setGender(String gender) {
        this.gender = gender;
    }

    public String getCountry() {
        return country;
    }

    public void setCountry(String country) {
        this.country = country;
    }

    public String getCity() {
        return city;
    }

    public void setCity(String city) {
        this.city = city;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public List<String> getLanguages() {
        return languages;
    }

    public void setLanguages(List<String> languages) {
        this.languages = languages;
    }

    public String getMaritalStatus() {
        return maritalStatus;
    }

    public void setMaritalStatus(String maritalStatus) {
        this.maritalStatus = maritalStatus;
    }

    public String getProfession() {
        return profession;
    }

    public void setProfession(String profession) {
        this.profession = profession;
    }

    public String getBio() {
        return bio;
    }

    public void setBio(String bio) {
        this.bio = bio;
    }

    public String getPhoneNumber() {
        return phoneNumber;
    }

    public void setPhoneNumber(String phoneNumber) {
        this.phoneNumber = phoneNumber;
    }

    public String getProfileImage() {
        return profileImage;
    }

    public void setProfileImage(String profileImage) {
        this.profileImage = profileImage;
    }

    public String getBackgroundImage() {
        return backgroundImage;
    }

    public void setBackgroundImage(String backgroundImage) {
        this.backgroundImage = backgroundImage;
    }

    public boolean isVerified() {
        return verified;
    }

    public void setVerified(boolean verified) {
        this.verified = verified;
    }

    public boolean isProfileCompleted() {
        return profileCompleted;
    }

    public String getSubscriptionTier() {
        return subscriptionTier;
    }

    public void setSubscriptionTier(String subscriptionTier) {
        this.subscriptionTier = subscriptionTier;
    }

    public boolean isFantasyAdultOptIn() {
        return fantasyAdultOptIn;
    }

    public void setFantasyAdultOptIn(boolean fantasyAdultOptIn) {
        this.fantasyAdultOptIn = fantasyAdultOptIn;
    }

    public void setProfileCompleted(boolean profileCompleted) {
        this.profileCompleted = profileCompleted;
    }

    public boolean isMustChangePassword() {
        return mustChangePassword;
    }

    public void setMustChangePassword(boolean mustChangePassword) {
        this.mustChangePassword = mustChangePassword;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public boolean isBlueTick() {
        return blueTick;
    }

    public void setBlueTick(boolean blueTick) {
        this.blueTick = blueTick;
    }

    public boolean isPhotoHidden() {
        return photoHidden;
    }

    public void setPhotoHidden(boolean photoHidden) {
        this.photoHidden = photoHidden;
    }

    public boolean isPhotoHiddenPaid() {
        return photoHiddenPaid;
    }

    public void setPhotoHiddenPaid(boolean photoHiddenPaid) {
        this.photoHiddenPaid = photoHiddenPaid;
    }
}