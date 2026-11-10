package com.roadnet.dto;

import com.roadnet.model.enums.AccountType;
import com.roadnet.model.enums.Gender;
import com.roadnet.model.enums.MaritalStatus;
import com.fasterxml.jackson.annotation.JsonAlias;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

public class RegisterRequest {

    @NotBlank(message = "Username is required")
    @Pattern(regexp = "^[a-zA-Z0-9_.]{3,30}$", message = "Username must be 3-30 characters (letters, numbers, underscores, dots)")
    private String username;

    @NotBlank(message = "Email is required")
    @Email(message = "Email must be valid")
    private String email;

    @NotBlank(message = "Password is required")
    @Size(min = 8, max = 100, message = "Password must be between 8 and 100 characters")
    private String password;

    @NotBlank(message = "Confirm password is required")
    private String confirmPassword;

    @NotNull(message = "Account type is required")
    private AccountType accountType = AccountType.INDIVIDUAL;

    @Size(max = 120, message = "Display name must be at most 120 characters")
    private String displayName;

    /**
     * Optional invite attribution captured at signup. Accepts the canonical
     * {@code referralCode} field as well as the {@code ref} / {@code referral}
     * aliases used by invite links (e.g. {@code ?ref=AB12CD34}).
     */
    @JsonAlias({"ref", "referral"})
    @Size(max = 24, message = "Referral code must be at most 24 characters")
    private String referralCode;

    public String getReferralCode() {
        return referralCode;
    }

    public void setReferralCode(String referralCode) {
        this.referralCode = referralCode;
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

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public String getConfirmPassword() {
        return confirmPassword;
    }

    public void setConfirmPassword(String confirmPassword) {
        this.confirmPassword = confirmPassword;
    }

    public AccountType getAccountType() {
        return accountType;
    }

    public void setAccountType(AccountType accountType) {
        this.accountType = accountType;
    }

    @Past(message = "Date of birth must be in the past")
    private LocalDate dob;

    private Gender gender;

    private String country;
    private String city;

    @Size(max = 255, message = "Address must be at most 255 characters")
    private String address;

    @Size(max = 10, message = "At most 10 languages")
    private List<String> languages;

    private MaritalStatus maritalStatus;

    @Size(max = 150, message = "Profession must be at most 150 characters")
    private String profession;

    @Size(max = 100, message = "Nationality must be at most 100 characters")
    private String nationality;

    @Size(max = 2000, message = "Bio must be at most 2000 characters")
    private String bio;

    public String getDisplayName() {
        return displayName;
    }

    public void setDisplayName(String displayName) {
        this.displayName = displayName;
    }

    public LocalDate getDob() {
        return dob;
    }

    public void setDob(LocalDate dob) {
        this.dob = dob;
    }

    public Gender getGender() {
        return gender;
    }

    public void setGender(Gender gender) {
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

    public MaritalStatus getMaritalStatus() {
        return maritalStatus;
    }

    public void setMaritalStatus(MaritalStatus maritalStatus) {
        this.maritalStatus = maritalStatus;
    }

    public String getProfession() {
        return profession;
    }

    public void setProfession(String profession) {
        this.profession = profession;
    }

    public String getNationality() {
        return nationality;
    }

    public void setNationality(String nationality) {
        this.nationality = nationality;
    }

    public String getBio() {
        return bio;
    }

    public void setBio(String bio) {
        this.bio = bio;
    }
}
