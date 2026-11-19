package com.roadnet.service;

import com.roadnet.dto.fantasy.FantasyProfileRequest;
import com.roadnet.dto.fantasy.FantasyProfileResponse;
import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.model.fantasy.FantasyProfile;
import com.roadnet.repository.fantasy.FantasyCategoryRepository;
import com.roadnet.repository.fantasy.FantasyProfileRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Objects;

/**
 * Fantasy Centre profile. Privacy is opt-in: a profile starts PRIVATE and only
 * becomes eligible for discovery when the owner explicitly raises visibility.
 */
@Service
public class FantasyProfileService {

    private final FantasyProfileRepository profiles;
    private final FantasyCategoryRepository categories;
    private final FantasyService fantasy;

    public FantasyProfileService(FantasyProfileRepository profiles,
                                 FantasyCategoryRepository categories,
                                 FantasyService fantasy) {
        this.profiles = profiles;
        this.categories = categories;
        this.fantasy = fantasy;
    }

    @Transactional(readOnly = true)
    public FantasyProfileResponse get(User viewer) {
        fantasy.requireAdult(viewer);
        return profiles.findByUserId(viewer.getId())
                .map(this::toResponse)
                .orElseGet(() -> empty(viewer));
    }

    @Transactional
    public FantasyProfileResponse save(User viewer, FantasyProfileRequest req) {
        fantasy.requireAdult(viewer);
        FantasyProfile profile = profiles.findByUserId(viewer.getId()).orElseGet(() -> {
            FantasyProfile p = new FantasyProfile();
            p.setUserId(viewer.getId());
            return p;
        });
        profile.setIntroduction(blankToNull(req.introduction()));
        profile.setConnectionIntention(blankToNull(req.connectionIntention()));
        profile.setExplorationReadiness(parseReadiness(req.explorationReadiness()));
        profile.setDesiredExperiences(blankToNull(req.desiredExperiences()));
        profile.setPreferredActivities(blankToNull(req.preferredActivities()));
        profile.setBoundaries(blankToNull(req.boundaries()));
        profile.setVisibility(parseVisibility(req.visibility()));
        profile.setCategorySlugs(validCategories(req.categorySlugs()));
        profile.setInterests(cleanList(req.interests(), 60));
        profile.setBoundaryRules(cleanList(req.boundaryRules(), 160));
        profile.setActive(true);
        return toResponse(profiles.save(profile));
    }

    @Transactional
    public FantasyProfileResponse pause(User viewer) {
        fantasy.requireAdult(viewer);
        FantasyProfile profile = requireProfile(viewer);
        profile.setPaused(true);
        return toResponse(profiles.save(profile));
    }

    @Transactional
    public FantasyProfileResponse resume(User viewer) {
        fantasy.requireAdult(viewer);
        FantasyProfile profile = requireProfile(viewer);
        profile.setPaused(false);
        profile.setActive(true);
        return toResponse(profiles.save(profile));
    }

    @Transactional(readOnly = true)
    public FantasyProfileResponse preview(User viewer) {
        fantasy.requireAdult(viewer);
        return profiles.findByUserId(viewer.getId()).map(this::toResponse).orElseGet(() -> empty(viewer));
    }

    private FantasyProfile requireProfile(User viewer) {
        return profiles.findByUserId(viewer.getId()).orElseThrow(() ->
                new ApiException("Create your fantasy profile first", HttpStatus.NOT_FOUND, "PROFILE_NOT_FOUND"));
    }

    private FantasyProfileResponse empty(User viewer) {
        return new FantasyProfileResponse(null, viewer.getId(), null, null, "CURIOUS", null, null,
                null, "PRIVATE", false, true, List.of(), List.of(), List.of(), 0, null, null);
    }

    private FantasyProfileResponse toResponse(FantasyProfile p) {
        return new FantasyProfileResponse(
                p.getId(), p.getUserId(), p.getIntroduction(), p.getConnectionIntention(),
                p.getExplorationReadiness().name(), p.getDesiredExperiences(), p.getPreferredActivities(),
                p.getBoundaries(), p.getVisibility().name(), p.isPaused(), p.isActive(),
                List.copyOf(p.getCategorySlugs()), List.copyOf(p.getInterests()),
                List.copyOf(p.getBoundaryRules()), completeness(p), p.getCreatedAt(), p.getUpdatedAt());
    }

    /** How much of the profile the member has filled in, 0-100. */
    public int completeness(FantasyProfile p) {
        int filled = 0;
        if (notBlank(p.getIntroduction())) filled++;
        if (notBlank(p.getConnectionIntention())) filled++;
        if (!p.getCategorySlugs().isEmpty()) filled++;
        if (!p.getInterests().isEmpty()) filled++;
        if (notBlank(p.getDesiredExperiences())) filled++;
        if (notBlank(p.getBoundaries())) filled++;
        return Math.round(filled * 100f / 6f);
    }

    private List<String> validCategories(List<String> slugs) {
        if (slugs == null) return new ArrayList<>();
        return slugs.stream()
                .filter(Objects::nonNull)
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .distinct()
                .filter(s -> categories.findBySlug(s).filter(c -> c.isActive()).isPresent())
                .limit(20)
                .toList();
    }

    private static List<String> cleanList(List<String> values, int maxLen) {
        if (values == null) return new ArrayList<>();
        return values.stream()
                .filter(Objects::nonNull)
                .map(String::trim)
                .filter(s -> !s.isEmpty() && s.length() <= maxLen)
                .distinct()
                .limit(30)
                .toList();
    }

    private static FantasyProfile.ExplorationReadiness parseReadiness(String value) {
        if (value == null || value.isBlank()) return FantasyProfile.ExplorationReadiness.CURIOUS;
        try {
            return FantasyProfile.ExplorationReadiness.valueOf(value.trim().toUpperCase(Locale.ROOT));
        } catch (Exception ex) {
            throw new ApiException("Unknown exploration readiness", HttpStatus.BAD_REQUEST, "INVALID_READINESS");
        }
    }

    private static FantasyProfile.FantasyProfileVisibility parseVisibility(String value) {
        if (value == null || value.isBlank()) return FantasyProfile.FantasyProfileVisibility.PRIVATE;
        try {
            return FantasyProfile.FantasyProfileVisibility.valueOf(value.trim().toUpperCase(Locale.ROOT));
        } catch (Exception ex) {
            throw new ApiException("Unknown visibility", HttpStatus.BAD_REQUEST, "INVALID_VISIBILITY");
        }
    }

    private static boolean notBlank(String s) { return s != null && !s.isBlank(); }

    private static String blankToNull(String s) { return notBlank(s) ? s.trim() : null; }
}
