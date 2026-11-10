package com.roadnet.dto;

import com.roadnet.model.enums.BringYouHere;
import com.roadnet.model.enums.Gender;
import com.roadnet.model.enums.GeoScope;
import com.roadnet.model.enums.Intention;
import com.roadnet.model.enums.MaritalStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

public class CompleteProfileRequest {

    private String bio;

    @NotNull(message = "Gender is required")
    private Gender gender;

    @NotNull(message = "Date of birth is required")
    @Past(message = "Date of birth must be in the past")
    private LocalDate dob;

    @NotNull(message = "What brings you here is required")
    private BringYouHere whatBringsYouHere;

    @Size(max = 20, message = "At most 20 interests")
    private List<String> interests;

    @Size(max = 20, message = "At most 20 geo scopes")
    private List<GeoScope> geoScopes;

    @Size(max = 9, message = "At most 9 intentions")
    private List<Intention> intentions;

    @Size(max = 10, message = "At most 10 languages")
    private List<String> languages;

    @Size(max = 30, message = "Phone number must be at most 30 characters")
    private String phoneNumber;

    @Size(max = 255, message = "Address must be at most 255 characters")
    private String address;

    @Size(max = 100)
    private String country;

    @Size(max = 100, message = "Nationality must be at most 100 characters")
    private String nationality;

    @Size(max = 50, message = "Identity card number must be at most 50 characters")
    private String identityCardNumber;

    @Size(max = 40, message = "Identity card type must be at most 40 characters")
    private String identityCardType;

    private LocalDate identityCardExpiry;

    @Size(max = 500, message = "Identity document reference is too long")
    private String identityCardDocUrl;

    @Size(max = 100, message = "City must be at most 100 characters")
    private String city;

    private MaritalStatus maritalStatus;

    @Size(max = 120, message = "Diaspora location must be at most 120 characters")
    private String diasporaLive;

    @Size(max = 120, message = "Diaspora origin must be at most 120 characters")
    private String diasporaOrigin;

    @Size(max = 300, message = "Diaspora bridge must be at most 300 characters")
    private String diasporaConnect;

    @Size(max = 40, message = "Intercontinental mode must be at most 40 characters")
    private String intercontinentalMode;

    private List<String> lifestyle;

    public String getBio() {
        return bio;
    }

    public void setBio(String bio) {
        this.bio = bio;
    }

    public Gender getGender() {
        return gender;
    }

    public void setGender(Gender gender) {
        this.gender = gender;
    }

    public LocalDate getDob() {
        return dob;
    }

    public void setDob(LocalDate dob) {
        this.dob = dob;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public String getCountry() {
        return country;
    }

    public void setCountry(String country) {
        this.country = country;
    }

    public String getNationality() {
        return nationality;
    }

    public void setNationality(String nationality) {
        this.nationality = nationality;
    }

    public String getIdentityCardNumber() {
        return identityCardNumber;
    }

    public void setIdentityCardNumber(String identityCardNumber) {
        this.identityCardNumber = identityCardNumber;
    }

    public String getIdentityCardType() {
        return identityCardType;
    }

    public void setIdentityCardType(String identityCardType) {
        this.identityCardType = identityCardType;
    }

    public LocalDate getIdentityCardExpiry() {
        return identityCardExpiry;
    }

    public void setIdentityCardExpiry(LocalDate identityCardExpiry) {
        this.identityCardExpiry = identityCardExpiry;
    }

    public String getIdentityCardDocUrl() {
        return identityCardDocUrl;
    }

    public void setIdentityCardDocUrl(String identityCardDocUrl) {
        this.identityCardDocUrl = identityCardDocUrl;
    }

    public String getCity() {
        return city;
    }

    public void setCity(String city) {
        this.city = city;
    }

    public String getPhoneNumber() {
        return phoneNumber;
    }

    public void setPhoneNumber(String phoneNumber) {
        this.phoneNumber = phoneNumber;
    }

    public BringYouHere getWhatBringsYouHere() {
        return whatBringsYouHere;
    }

    public void setWhatBringsYouHere(BringYouHere whatBringsYouHere) {
        this.whatBringsYouHere = whatBringsYouHere;
    }

    public List<String> getInterests() {
        return interests;
    }

    public void setInterests(List<String> interests) {
        this.interests = interests;
    }

    public List<GeoScope> getGeoScopes() {
        return geoScopes;
    }

    public void setGeoScopes(List<GeoScope> geoScopes) {
        this.geoScopes = geoScopes;
    }

    public List<Intention> getIntentions() {
        return intentions;
    }

    public void setIntentions(List<Intention> intentions) {
        this.intentions = intentions;
    }

    public List<String> getLanguages() {
        return languages;
    }

    public void setLanguages(List<String> languages) {
        this.languages = languages;
    }

    public MaritalStatus getMaritalStatus() {
        return maritalStatus;
    }

    public void setMaritalStatus(MaritalStatus maritalStatus) {
        this.maritalStatus = maritalStatus;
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

    public List<String> getLifestyle() {
        return lifestyle;
    }

    public void setLifestyle(List<String> lifestyle) {
        this.lifestyle = lifestyle;
    }
}