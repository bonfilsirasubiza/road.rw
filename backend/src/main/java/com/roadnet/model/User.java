package com.roadnet.model;

import com.roadnet.model.enums.AccountType;
import com.roadnet.model.enums.Gender;
import com.roadnet.model.enums.MaritalStatus;
import com.roadnet.model.enums.Role;
import com.roadnet.model.enums.SubscriptionTier;
import com.roadnet.model.enums.UserStatus;
import com.roadnet.model.enums.VerificationLevel;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 50)
    private String username;

    @Column(nullable = false, unique = true, length = 255)
    private String email;

    @Column(nullable = false, length = 255)
    private String passwordHash;

    @Column(length = 64)
    private String resetToken;

    @Column
    private LocalDateTime resetTokenExpiresAt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private AccountType accountType = AccountType.INDIVIDUAL;

    @Column(nullable = false, length = 120)
    private String displayName;

    @Column
    private LocalDate dob;

    /**
     * Explicit, withdrawable opt-in for the gated adult Fantasy Centre category.
     * Nothing in that category is visible or usable without this being true (on
     * top of the {@code fantasy_category_adult} feature flag and an 18+ DOB).
     */
    @Column(name = "fantasy_adult_optin", nullable = false)
    private boolean fantasyAdultOptin = false;

    @Column(name = "fantasy_adult_optin_at")
    private LocalDateTime fantasyAdultOptinAt;

    @Enumerated(EnumType.STRING)
    @Column
    private Gender gender;

    @Column(length = 100)
    private String city;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "country_id")
    private Country country;

    @Column(length = 255)
    private String address;

    @ManyToMany(fetch = FetchType.EAGER)
    @JoinTable(name = "user_languages",
            joinColumns = @JoinColumn(name = "user_id"),
            inverseJoinColumns = @JoinColumn(name = "language_id"))
    private List<Language> languages = new ArrayList<>();

    @Enumerated(EnumType.STRING)
    @Column(length = 30)
    private MaritalStatus maritalStatus;

    @Column(length = 150)
    private String profession;

    @Column(length = 100)
    private String nationality;

    @Column(length = 50)
    private String identityCardNumber;

    /** Identity document captured in the onboarding identity step. */
    @Column(length = 40)
    private String identityCardType;

    private LocalDate identityCardExpiry;

    /** Private reference to the uploaded scan (never shown on the public profile). */
    @Column(length = 500)
    private String identityCardDocUrl;

    @Column(columnDefinition = "TEXT")
    private String bio;

    @Column(length = 30)
    private String phoneNumber;

    @Column(length = 255)
    private String profileImage;

    @Column(length = 255)
    private String backgroundImage;

    @Column(nullable = false)
    private boolean verified = true;

    @Column(nullable = false)
    private boolean profileCompleted = false;

    /**
     * The account is signed in on a temporary password and must choose its own
     * before it counts as properly set up. Set when a Road Manager creates the
     * account (the temp password is emailed in plaintext), cleared the moment the
     * holder sets a real one. See V23.
     */
    @Column(nullable = false)
    private boolean mustChangePassword = false;

    @Column(nullable = false)
    private boolean discoverable = true;

    @Column(nullable = false)
    private boolean showProfileInDiscover = true;

    @Column(nullable = false)
    private boolean allowIntroductions = true;

    /**
     * Paid photo privacy. Photos are only hidden from other members while both
     * flags are true: the member chose it and the configured fee was settled.
     * The member themselves and Super Admins always see the real photos.
     */
    @Column(nullable = false)
    private boolean photoHidden = false;

    @Column(nullable = false)
    private boolean photoHiddenPaid = false;

    @Column
    private LocalDateTime photoHiddenPaidAt;

    @Column
    private Long photoHiddenFeeRwf;

    @Column(length = 80)
    private String photoHiddenPaymentRef;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private Role role = Role.USER;

    @Enumerated(EnumType.STRING)
    @Column(name = "user_status", nullable = false, length = 20)
    private UserStatus status = UserStatus.ACTIVE;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private VerificationLevel verificationLevel = VerificationLevel.EMAIL;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private SubscriptionTier subscriptionTier = SubscriptionTier.FREE;

    @Column
    private LocalDateTime lastActiveAt;

@Column
    private LocalDateTime lastShownAt;

    @Column
    private LocalDateTime createdAt;

    /** Road Points balance (ROAD-NET-STRATEGY-DOC §3/§5) — non-cash loyalty points. */
    @Column(nullable = false)
    private long pointsBalance = 0;

    /**
     * Bumped on password reset / security events to invalidate all previously
     * issued JWTs. Tokens claim this version and are rejected on mismatch.
     */
    @Column(name = "token_version", nullable = false)
    private int tokenVersion = 0;

    /** Road Wallet balance (ROAD-NET-STRATEGY-DOC §3/§8) — significant monetary value, in RWF. */
    @Column(nullable = false)
    private long walletBalance = 0;

    /** Reusable referral code (invite a friend). */
    @Column(length = 24)
    private String referralCode;

    /** Referrer user id — set when joining via a referral code (quality-referral model). */
    @Column
    private Long referredById;

    /** 24h premium discovery window granted by the 250-point milestone (STRATEGY §5/§10). */
    @Column
    private LocalDateTime premiumDiscoveryUntil;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }

        if (lastActiveAt == null) {
            lastActiveAt = createdAt;
        }
    }

    public static String usernameFromEmail(String email) {
        if (email == null || email.isBlank()) {
            return "user" + (System.nanoTime() % 100_000);
        }
        String local = email.split("@")[0].trim().toLowerCase()
                .replaceAll("[^a-z0-9._-]", "_");
        if (local.isBlank()) {
            local = "user";
        }
        return local.length() > 50 ? local.substring(0, 50) : local;
    }

    public Long getId() {
        return id;
    }

    public LocalDateTime getPremiumDiscoveryUntil() {
        return premiumDiscoveryUntil;
    }

    public void setPremiumDiscoveryUntil(LocalDateTime premiumDiscoveryUntil) {
        this.premiumDiscoveryUntil = premiumDiscoveryUntil;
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

    public AccountType getAccountType() {
        return accountType;
    }

    public void setAccountType(AccountType accountType) {
        this.accountType = accountType;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public void setPasswordHash(String passwordHash) {
        this.passwordHash = passwordHash;
    }

    public String getResetToken() {
        return resetToken;
    }

    public void setResetToken(String resetToken) {
        this.resetToken = resetToken;
    }

    public LocalDateTime getResetTokenExpiresAt() {
        return resetTokenExpiresAt;
    }

    public void setResetTokenExpiresAt(LocalDateTime resetTokenExpiresAt) {
        this.resetTokenExpiresAt = resetTokenExpiresAt;
    }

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

    public boolean isFantasyAdultOptin() {
        return fantasyAdultOptin;
    }

    public void setFantasyAdultOptin(boolean fantasyAdultOptin) {
        this.fantasyAdultOptin = fantasyAdultOptin;
    }

    public LocalDateTime getFantasyAdultOptinAt() {
        return fantasyAdultOptinAt;
    }

    public void setFantasyAdultOptinAt(LocalDateTime fantasyAdultOptinAt) {
        this.fantasyAdultOptinAt = fantasyAdultOptinAt;
    }

    public Gender getGender() {
        return gender;
    }

    public void setGender(Gender gender) {
        this.gender = gender;
    }

    public Country getCountry() {
        return country;
    }

    public void setCountry(Country country) {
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

    public List<Language> getLanguages() {
        return languages;
    }

    public void setLanguages(List<Language> languages) {
        this.languages = languages;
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

    public String getBio() {
        return bio;
    }

    public void setBio(String bio) {
        this.bio = bio;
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

    public void setProfileCompleted(boolean profileCompleted) {
        this.profileCompleted = profileCompleted;
    }

    public boolean isMustChangePassword() {
        return mustChangePassword;
    }

    public void setMustChangePassword(boolean mustChangePassword) {
        this.mustChangePassword = mustChangePassword;
    }

    public boolean isDiscoverable() {
        return discoverable;
    }

    public void setDiscoverable(boolean discoverable) {
        this.discoverable = discoverable;
    }

    public boolean isShowProfileInDiscover() {
        return showProfileInDiscover;
    }

    public void setShowProfileInDiscover(boolean showProfileInDiscover) {
        this.showProfileInDiscover = showProfileInDiscover;
    }

    public boolean isAllowIntroductions() {
        return allowIntroductions;
    }

    public void setAllowIntroductions(boolean allowIntroductions) {
        this.allowIntroductions = allowIntroductions;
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

    public LocalDateTime getPhotoHiddenPaidAt() {
        return photoHiddenPaidAt;
    }

    public void setPhotoHiddenPaidAt(LocalDateTime photoHiddenPaidAt) {
        this.photoHiddenPaidAt = photoHiddenPaidAt;
    }

    public Long getPhotoHiddenFeeRwf() {
        return photoHiddenFeeRwf;
    }

    public void setPhotoHiddenFeeRwf(Long photoHiddenFeeRwf) {
        this.photoHiddenFeeRwf = photoHiddenFeeRwf;
    }

    public String getPhotoHiddenPaymentRef() {
        return photoHiddenPaymentRef;
    }

    public void setPhotoHiddenPaymentRef(String photoHiddenPaymentRef) {
        this.photoHiddenPaymentRef = photoHiddenPaymentRef;
    }

    /** Photos are only withheld when the member asked for it and paid for it. */
    public boolean shouldHidePhotos() {
        return photoHidden && photoHiddenPaid;
    }

    public Role getRole() {
        return role;
    }

    public void setRole(Role role) {
        this.role = role;
    }

    public UserStatus getStatus() {
        return status;
    }

    public void setStatus(UserStatus status) {
        this.status = status;
    }

    public VerificationLevel getVerificationLevel() {
        return verificationLevel;
    }

    public void setVerificationLevel(VerificationLevel verificationLevel) {
        this.verificationLevel = verificationLevel;
    }

    public SubscriptionTier getSubscriptionTier() {
        return subscriptionTier;
    }

    public void setSubscriptionTier(SubscriptionTier subscriptionTier) {
        this.subscriptionTier = subscriptionTier;
    }

    public LocalDateTime getLastActiveAt() {
        return lastActiveAt;
    }

    public void setLastActiveAt(LocalDateTime lastActiveAt) {
        this.lastActiveAt = lastActiveAt;
    }

    public LocalDateTime getLastShownAt() {
        return lastShownAt;
    }

    public void setLastShownAt(LocalDateTime lastShownAt) {
        this.lastShownAt = lastShownAt;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public String getPhone() {
        return phoneNumber;
    }

    public void setPhone(String phone) {
        this.phoneNumber = phone;
    }

    public long getPointsBalance() {
        return pointsBalance;
    }

    public void setPointsBalance(long pointsBalance) {
        this.pointsBalance = pointsBalance;
    }

    public long getWalletBalance() {
        return walletBalance;
    }

    public void setWalletBalance(long walletBalance) {
        this.walletBalance = walletBalance;
    }

    public String getReferralCode() {
        return referralCode;
    }

    public void setReferralCode(String referralCode) {
        this.referralCode = referralCode;
    }

    public Long getReferredById() {
        return referredById;
    }

    public void setReferredById(Long referredById) {
        this.referredById = referredById;
    }

    public int getTokenVersion() {
        return tokenVersion;
    }

    public void setTokenVersion(int tokenVersion) {
        this.tokenVersion = tokenVersion;
    }

    /**
     * Invalidates every JWT already issued to this member.
     *
     * <p>A status change on its own is not enough to lock someone out. Both
     * {@code JwtAuthenticationFilter} and the chat WebSocket compare the token
     * claim against this counter, but that comparison only fires if something
     * increments it — and the moderation paths were setting {@code SUSPENDED}
     * without touching it, so an already-issued token kept working for the full
     * token TTL after an admin banned the account.
     *
     * <p>Call this whenever a member loses access (suspend, ban, delete,
     * delete-everything) so the revocation is immediate rather than eventual.
     */
    public void revokeSessions() {
        this.tokenVersion = this.tokenVersion + 1;
    }
}