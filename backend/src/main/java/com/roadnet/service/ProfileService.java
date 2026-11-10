package com.roadnet.service;

import com.roadnet.dto.CompleteProfileRequest;
import com.roadnet.dto.ProfileResponse;
import com.roadnet.dto.UpdatePreferencesRequest;
import com.roadnet.exception.ApiException;
import com.roadnet.model.Country;
import com.roadnet.model.Interest;
import com.roadnet.model.Language;
import com.roadnet.model.Preference;
import com.roadnet.model.ProfileMedia;
import com.roadnet.model.User;
import com.roadnet.model.enums.GeoScope;
import com.roadnet.model.enums.MediaModerationStatus;
import com.roadnet.repository.CountryRepository;
import com.roadnet.repository.InterestRepository;
import com.roadnet.repository.LanguageRepository;
import com.roadnet.repository.PreferenceRepository;
import com.roadnet.repository.ProfileMediaRepository;
import com.roadnet.repository.UserRepository;
import com.roadnet.service.trust.ContactValidationService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.Period;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class ProfileService {

    private final UserRepository userRepository;
    private final PreferenceRepository preferenceRepository;
    private final CountryRepository countryRepository;
    private final LanguageRepository languageRepository;
    private final InterestRepository interestRepository;
    private final UserMapper userMapper;
    private final PreferenceMapper preferenceMapper;
    private final ProfileMediaRepository profileMediaRepository;
    private final com.roadnet.rewards.service.RewardsCoreService rewardsCore;
    private final ContactValidationService contactValidation;

    public ProfileService(UserRepository userRepository,
                          PreferenceRepository preferenceRepository,
                          CountryRepository countryRepository,
                          LanguageRepository languageRepository,
                          InterestRepository interestRepository,
                          UserMapper userMapper,
                          PreferenceMapper preferenceMapper,
                          ProfileMediaRepository profileMediaRepository,
                          com.roadnet.rewards.service.RewardsCoreService rewardsCore,
                          ContactValidationService contactValidation) {
        this.userRepository = userRepository;
        this.preferenceRepository = preferenceRepository;
        this.countryRepository = countryRepository;
        this.languageRepository = languageRepository;
        this.interestRepository = interestRepository;
        this.userMapper = userMapper;
        this.preferenceMapper = preferenceMapper;
        this.profileMediaRepository = profileMediaRepository;
        this.rewardsCore = rewardsCore;
        this.contactValidation = contactValidation;
    }

    @Transactional
    public ProfileResponse completeProfile(Long userId, CompleteProfileRequest request) {
        // Serialise completion for this member. Without the row lock, a double
        // submit can pass the `isProfileCompleted` check twice and award the
        // onboarding points twice.
        User user = userRepository.findByIdForUpdate(userId)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));

        if (user.isProfileCompleted()) {
            // Idempotent finish: a retried or double-submitted completion after a
            // dropped response must return the same profile, not an error and
            // never award onboarding points twice.
            return getProfile(userId);
        }

        if (request.getDob() == null) {
            throw new ApiException("Date of birth is required", HttpStatus.BAD_REQUEST);
        }
        int age = Period.between(request.getDob(), LocalDate.now()).getYears();
        if (age < 18) {
            throw new ApiException("You must be at least 18 years old to use ROAD.rw.", HttpStatus.BAD_REQUEST);
        }
        if (request.getCountry() == null || request.getCountry().isBlank()) {
            throw new ApiException("Country is required", HttpStatus.BAD_REQUEST);
        }
        Country country = countryRepository.findByNameIgnoreCase(request.getCountry().trim())
                .orElseThrow(() -> new ApiException(
                        "Selected country is not valid. Please choose from the available countries.",
                        HttpStatus.BAD_REQUEST));

        validateInterests(request.getInterests());
        validateIdentityDocument(request, country);

        if (request.getPhoneNumber() != null && !request.getPhoneNumber().isBlank()) {
            contactValidation.requireRealPhone(request.getPhoneNumber(), country.getPhoneCode(), country.getCode(),
                    "complete-profile");
        }

        user.setBio(request.getBio());
        user.setGender(request.getGender());
        user.setDob(request.getDob());
        user.setCountry(country);
        user.setCity(request.getCity());
        user.setNationality(request.getNationality());
        user.setIdentityCardNumber(request.getIdentityCardNumber());
        user.setIdentityCardType(request.getIdentityCardType());
        user.setIdentityCardExpiry(request.getIdentityCardExpiry());
        user.setIdentityCardDocUrl(request.getIdentityCardDocUrl());
        user.setAddress(request.getAddress());
        user.setPhoneNumber(request.getPhoneNumber());
        user.setLanguages(resolveLanguages(request.getLanguages()));
        if (request.getMaritalStatus() != null) {
            user.setMaritalStatus(request.getMaritalStatus());
        }
        user.setVerified(true);
        user.setProfileCompleted(true);
        User saved = userRepository.save(user);

        rewardsCore.awardOneTime(userId, com.roadnet.rewards.model.PointsAction.PROFILE_COMPLETE,
                "Onboarding profile completed");

        Preference preference = preferenceRepository.findByUserId(userId).orElse(new Preference());
        preference.setUserId(userId);
        preference.setWhatBringsYouHere(request.getWhatBringsYouHere());
        preference.setGeoScopes(request.getGeoScopes() == null ? new ArrayList<>() : request.getGeoScopes());
        preference.setGeoScope(request.getGeoScopes() != null && !request.getGeoScopes().isEmpty()
                ? request.getGeoScopes().get(0) : preference.getGeoScope());
        preference.setIntentions(request.getIntentions() == null ? new ArrayList<>() : request.getIntentions());
        preference.setInterests(request.getInterests() == null ? new ArrayList<>() : request.getInterests());
        preference.setLifestyle(request.getLifestyle() == null ? new ArrayList<>() : request.getLifestyle());
        preference.setDiasporaLive(request.getDiasporaLive());
        preference.setDiasporaOrigin(request.getDiasporaOrigin());
        preference.setDiasporaConnect(request.getDiasporaConnect());
        preference.setIntercontinentalMode(request.getIntercontinentalMode());
        Preference savedPref = preferenceRepository.save(preference);

        return new ProfileResponse(userMapper.toResponse(saved), preferenceMapper.toResponse(savedPref));
    }

    /**
     * Updates the discovery preferences a member can change at any time, without touching
     * compatibility-critical profile fields (gender, date of birth, country) that are locked
     * after onboarding. Only fields present in the request are modified.
     */
    @Transactional
    public ProfileResponse updatePreferences(Long userId, UpdatePreferencesRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));

        Preference preference = preferenceRepository.findByUserId(userId).orElse(new Preference());
        preference.setUserId(userId);

        if (request.geoScopes() != null) {
            List<GeoScope> scopes = new ArrayList<>(request.geoScopes());
            preference.setGeoScopes(scopes);
            if (!scopes.isEmpty()) {
                preference.setGeoScope(scopes.get(0));
            } else if (preference.getGeoScope() == null) {
                preference.setGeoScope(GeoScope.LOCAL);
            }
        } else if (preference.getGeoScope() == null) {
            preference.setGeoScope(GeoScope.LOCAL);
        }

        if (request.intentions() != null) {
            preference.setIntentions(new ArrayList<>(request.intentions()));
        }

        preference.setDiasporaLive(blankToNull(request.diasporaLive()));
        preference.setDiasporaOrigin(blankToNull(request.diasporaOrigin()));
        preference.setDiasporaConnect(blankToNull(request.diasporaConnect()));
        preference.setIntercontinentalMode(blankToNull(request.intercontinentalMode()));

        Preference savedPref = preferenceRepository.save(preference);
        return new ProfileResponse(userMapper.toResponse(user), preferenceMapper.toResponse(savedPref));
    }

    private static final java.util.Set<String> ID_DOCUMENT_TYPES = java.util.Set.of(
            "NATIONAL_ID", "PASSPORT", "DRIVERS_LICENSE", "STATE_ID");

    private static final java.util.Map<String, java.util.regex.Pattern> NATIONAL_ID_PATTERNS =
            java.util.Map.ofEntries(
                    java.util.Map.entry("rwanda", java.util.regex.Pattern.compile("^\\d{16}$")),
                    java.util.Map.entry("burundi", java.util.regex.Pattern.compile("^\\d{10,16}$")),
                    java.util.Map.entry("kenya", java.util.regex.Pattern.compile("^\\d{7,8}$")),
                    java.util.Map.entry("tanzania", java.util.regex.Pattern.compile("^\\d{15,20}$")),
                    java.util.Map.entry("uganda", java.util.regex.Pattern.compile("^\\d{14}$")),
                    java.util.Map.entry("nigeria", java.util.regex.Pattern.compile("^\\d{11}$")),
                    java.util.Map.entry("ghana", java.util.regex.Pattern.compile("^\\d{10}$|^\\d{15}$")),
                    java.util.Map.entry("south africa", java.util.regex.Pattern.compile("^\\d{13}$")),
                    java.util.Map.entry("ethiopia", java.util.regex.Pattern.compile("^\\d{10,16}$")),
                    java.util.Map.entry("egypt", java.util.regex.Pattern.compile("^\\d{14}$")),
                    java.util.Map.entry("india", java.util.regex.Pattern.compile("^\\d{12}$")),
                    java.util.Map.entry("turkey", java.util.regex.Pattern.compile("^\\d{11}$")),
                    java.util.Map.entry("united kingdom", java.util.regex.Pattern.compile("^[A-Z]{2}\\d{6}[A-Z]$")),
                    java.util.Map.entry("united states", java.util.regex.Pattern.compile("^\\d{9}$")),
                    java.util.Map.entry("canada", java.util.regex.Pattern.compile("^\\d{9}$")),
                    java.util.Map.entry("france", java.util.regex.Pattern.compile("^(?:[12])?\\d{13,15}$")),
                    java.util.Map.entry("germany", java.util.regex.Pattern.compile("^[A-Z0-9]{9}$")));

    /**
     * Server-side mirror of the document checks in the browser. Client checks
     * are a courtesy; this is the authoritative gate. The raw number is only
     * stored on the private profile, never logged.
     */
    private void validateIdentityDocument(CompleteProfileRequest request, Country country) {
        String type = request.getIdentityCardType() == null
                ? "NATIONAL_ID" : request.getIdentityCardType().trim().toUpperCase();
        if (!ID_DOCUMENT_TYPES.contains(type)) {
            throw new ApiException("Choose a supported identity document type.", HttpStatus.BAD_REQUEST);
        }

        String number = request.getIdentityCardNumber() == null
                ? "" : request.getIdentityCardNumber().replaceAll("[^A-Za-z0-9]", "").toUpperCase();
        if (number.isEmpty()) {
            throw new ApiException("Enter the number printed on your identity document.", HttpStatus.BAD_REQUEST);
        }
        if (number.length() > 50) {
            throw new ApiException("Identity document number is too long.", HttpStatus.BAD_REQUEST);
        }

        if ("NATIONAL_ID".equals(type)) {
            java.util.regex.Pattern pattern = NATIONAL_ID_PATTERNS.get(
                    country.getName() == null ? "" : country.getName().toLowerCase());
            if (pattern != null && !pattern.matcher(number).matches()) {
                throw new ApiException("That does not look like a valid " + country.getName()
                        + " national ID number.", HttpStatus.BAD_REQUEST);
            }
            if (pattern == null && (number.length() < 5 || number.length() > 50)) {
                throw new ApiException("Identity card number must be 5-50 characters.", HttpStatus.BAD_REQUEST);
            }
        } else if ("PASSPORT".equals(type)) {
            if (!number.matches("^[A-Z0-9]{5,12}$")) {
                throw new ApiException("Enter the 5-12 character passport number.", HttpStatus.BAD_REQUEST);
            }
        } else {
            if (!number.matches("^[A-Z0-9-]{3,20}$")) {
                throw new ApiException("Enter a valid licence or state ID number.", HttpStatus.BAD_REQUEST);
            }
        }

        LocalDate expiry = request.getIdentityCardExpiry();
        if (expiry != null && !expiry.isAfter(LocalDate.now())) {
            throw new ApiException("This identity document is expired. Use a current one.", HttpStatus.BAD_REQUEST);
        }
        if (expiry == null && !"NATIONAL_ID".equals(type)) {
            throw new ApiException("Enter the document expiry date.", HttpStatus.BAD_REQUEST);
        }
    }

    private static String blankToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    @Transactional
    public User setProfileImage(Long userId, String path) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
        user.setProfileImage(path);
        return userRepository.save(user);
    }

    @Transactional
    public User setBackgroundImage(Long userId, String path) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
        user.setBackgroundImage(path);
        return userRepository.save(user);
    }

    @Transactional
    public User addLanguages(Long userId, List<String> languageNames) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
        if (languageNames == null || languageNames.isEmpty()) {
            throw new ApiException("No languages supplied", HttpStatus.BAD_REQUEST);
        }
        List<Language> current = new ArrayList<>(user.getLanguages());
        for (String name : languageNames) {
            if (name == null || name.isBlank()) {
                continue;
            }
            Language lang = languageRepository.findByNameIgnoreCase(name.trim())
                    .orElseThrow(() -> new ApiException("Unknown language: " + name.trim(), HttpStatus.BAD_REQUEST));
            boolean already = current.stream().anyMatch(l -> l.getId().equals(lang.getId()));
            if (!already) {
                current.add(lang);
            }
        }
        user.setLanguages(current);
        return userRepository.save(user);
    }

    @Transactional(readOnly = true)
    public ProfileResponse getProfile(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
        Preference preference = preferenceRepository.findByUserId(userId).orElse(null);
        return new ProfileResponse(userMapper.toResponse(user), preferenceMapper.toResponse(preference));
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listMediaQueue() {
        List<ProfileMedia> all = profileMediaRepository.findAll();
        List<Map<String, Object>> result = new ArrayList<>();
        for (ProfileMedia m : all) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", m.getId());
            row.put("profileId", m.getProfileId());
            row.put("url", m.getUrl());
            row.put("type", m.getType() != null ? m.getType().name() : null);
            row.put("moderationStatus", m.getModerationStatus() != null ? m.getModerationStatus().name() : null);
            row.put("autoFlagReason", m.getAutoFlagReason());
            row.put("reviewedByAdminId", m.getReviewedByAdminId());
            result.add(row);
        }
        return result;
    }

    @Transactional
    public Map<String, String> approveMedia(Long adminUserId, Long mediaId, String ip) {
        ProfileMedia media = profileMediaRepository.findById(mediaId)
                .orElseThrow(() -> new ApiException("Media not found: " + mediaId, HttpStatus.NOT_FOUND));
        media.setModerationStatus(MediaModerationStatus.APPROVED);
        media.setReviewedByAdminId(adminUserId);
        profileMediaRepository.save(media);
        Map<String, String> result = new LinkedHashMap<>();
        result.put("status", "APPROVED");
        result.put("id", String.valueOf(mediaId));
        return result;
    }

    @Transactional
    public Map<String, String> rejectMedia(Long adminUserId, Long mediaId, String reasonCode, String ip) {
        ProfileMedia media = profileMediaRepository.findById(mediaId)
                .orElseThrow(() -> new ApiException("Media not found: " + mediaId, HttpStatus.NOT_FOUND));
        media.setModerationStatus(MediaModerationStatus.REJECTED);
        media.setReviewedByAdminId(adminUserId);
        profileMediaRepository.save(media);
        Map<String, String> result = new LinkedHashMap<>();
        result.put("status", "REJECTED");
        result.put("id", String.valueOf(mediaId));
        result.put("reasonCode", reasonCode != null ? reasonCode : "");
        return result;
    }

    private List<Language> resolveLanguages(List<String> names) {
        if (names == null || names.isEmpty()) {
            return new ArrayList<>();
        }
        List<String> cleaned = names.stream()
                .filter(n -> n != null && !n.isBlank())
                .map(String::trim)
                .toList();
        if (cleaned.isEmpty()) {
            return new ArrayList<>();
        }
        Map<String, Language> byName = new java.util.HashMap<>();
        for (Language lang : languageRepository.findByNameIgnoreCaseIn(cleaned)) {
            byName.put(lang.getName().toLowerCase(), lang);
        }
        List<Language> result = new ArrayList<>();
        for (String name : cleaned) {
            Language lang = byName.get(name.toLowerCase());
            if (lang == null) {
                throw new ApiException("Unknown language: " + name, HttpStatus.BAD_REQUEST);
            }
            if (result.stream().noneMatch(l -> l.getId().equals(lang.getId()))) {
                result.add(lang);
            }
        }
        return result;
    }

    private void validateInterests(List<String> interests) {
        if (interests == null || interests.isEmpty()) {
            return;
        }
        List<String> cleaned = interests.stream()
                .filter(n -> n != null && !n.isBlank())
                .map(String::trim)
                .toList();
        if (cleaned.isEmpty()) {
            return;
        }
        Set<String> known = new java.util.HashSet<>();
        for (Interest interest : interestRepository.findByNameIgnoreCaseIn(cleaned)) {
            known.add(interest.getName().toLowerCase());
        }
        for (String name : cleaned) {
            if (!known.contains(name.toLowerCase())) {
                throw new ApiException("Unknown interest: " + name, HttpStatus.BAD_REQUEST);
            }
        }
    }
}