package com.roadnet.service;

import com.roadnet.dto.CompatibilityResult;
import com.roadnet.dto.CompatibilityResult.CategoryScore;
import com.roadnet.model.Preference;
import com.roadnet.model.User;
import com.roadnet.model.enums.GeoScope;
import com.roadnet.model.enums.Intention;
import com.roadnet.repository.PreferenceRepository;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class CompatibilityService {

    private static final int MAX_RELATIONSHIP_INTENTION = 25;
    private static final int MAX_GEOGRAPHIC = 10;
    private static final int MAX_INTERESTS = 15;
    private static final int MAX_LIFESTYLE = 15;
    private static final int MAX_LANGUAGES = 10;
    private static final int MAX_LONG_DISTANCE = 5;
    private static final int MAX_OTHER_PREFERENCES = 20;
    private static final int TOTAL_MAX = 100;
    /**
     * Points every pair starts from, so a brand new profile is not scored at
     * zero against everyone simply because it has no preferences filled in yet.
     * Offsets the 100-point category scale and is clamped by {@link #TOTAL_MAX},
     * so the seven documented weights above are unchanged.
     */
    private static final int BASELINE = 30;

    private final PreferenceRepository preferenceRepository;

    public CompatibilityService(PreferenceRepository preferenceRepository) {
        this.preferenceRepository = preferenceRepository;
    }

    public CompatibilityResult calculate(User currentUser, User candidate) {
        Preference userPref = preferenceRepository.findByUserId(currentUser.getId()).orElse(null);
        Preference candidatePref = preferenceRepository.findByUserId(candidate.getId()).orElse(null);
        return score(currentUser, candidate, userPref, candidatePref);
    }

    /**
     * Batch scoring for a population of candidates: loads every preference once per call
     * instead of two lookups per candidate.
     */
    public Map<Long, CompatibilityResult> calculateForUsers(User currentUser, Collection<User> candidates) {
        List<Long> ids = new ArrayList<>(candidates.size() + 1);
        ids.add(currentUser.getId());
        for (User c : candidates) {
            ids.add(c.getId());
        }
        Map<Long, Preference> prefs = preferenceRepository.findByUserIdIn(ids).stream()
                .collect(Collectors.toMap(Preference::getUserId, p -> p));

        Map<Long, CompatibilityResult> results = new HashMap<>(candidates.size());
        for (User c : candidates) {
            results.put(c.getId(), score(currentUser, c,
                    prefs.get(currentUser.getId()), prefs.get(c.getId())));
        }
        return results;
    }

    private CompatibilityResult score(User currentUser, User candidate,
                                      Preference userPref, Preference candidatePref) {

        Map<String, CategoryScore> breakdown = new LinkedHashMap<>();
        breakdown.put("baseline", new CategoryScore(BASELINE, BASELINE));

        int relationshipScore = scoreRelationshipIntention(userPref, candidatePref);
        breakdown.put("relationshipIntention", new CategoryScore(relationshipScore, MAX_RELATIONSHIP_INTENTION));

        int geoScore = scoreGeographic(currentUser, candidate, userPref, candidatePref);
        breakdown.put("geographicPreference", new CategoryScore(geoScore, MAX_GEOGRAPHIC));

        int interestScore = scoreInterests(userPref, candidatePref);
        breakdown.put("interests", new CategoryScore(interestScore, MAX_INTERESTS));

        int lifestyleScore = scoreLifestyle(userPref, candidatePref);
        breakdown.put("lifestyle", new CategoryScore(lifestyleScore, MAX_LIFESTYLE));

        int languageScore = scoreLanguages(currentUser, candidate);
        breakdown.put("languages", new CategoryScore(languageScore, MAX_LANGUAGES));

        int longDistScore = scoreLongDistance(userPref, candidatePref);
        breakdown.put("longDistancePreference", new CategoryScore(longDistScore, MAX_LONG_DISTANCE));

        int otherScore = scoreOtherPreferences(currentUser, candidate, userPref, candidatePref);
        breakdown.put("otherPreferences", new CategoryScore(otherScore, MAX_OTHER_PREFERENCES));

        int categories = relationshipScore + geoScore + interestScore + lifestyleScore
                + languageScore + longDistScore + otherScore;
        int total = Math.min(BASELINE + categories, TOTAL_MAX);

        return new CompatibilityResult(total, breakdown);
    }

    private int scoreRelationshipIntention(Preference userPref, Preference candidatePref) {
        if (userPref == null || candidatePref == null) return 0;

        Set<Intention> userIntentions = new HashSet<>(userPref.getIntentions());
        Set<Intention> candidateIntentions = new HashSet<>(candidatePref.getIntentions());

        if (userIntentions.isEmpty() || candidateIntentions.isEmpty()) return 0;

        Set<Intention> intersection = new HashSet<>(userIntentions);
        intersection.retainAll(candidateIntentions);

        if (intersection.isEmpty()) {
            boolean bothMarriage = userIntentions.contains(Intention.MARRIAGE)
                    && candidateIntentions.contains(Intention.MARRIAGE);
            boolean bothSerious = userIntentions.contains(Intention.SERIOUS_RELATIONSHIP)
                    && candidateIntentions.contains(Intention.SERIOUS_RELATIONSHIP);

            if (bothMarriage || bothSerious) return MAX_RELATIONSHIP_INTENTION / 2;
            return 0;
        }

        long exactMatches = intersection.stream()
                .filter(i -> i == Intention.MARRIAGE || i == Intention.SERIOUS_RELATIONSHIP
                        || i == Intention.DATING || i == Intention.FRIENDSHIP)
                .count();

        if (exactMatches > 0) return MAX_RELATIONSHIP_INTENTION;

        return (int) Math.round(MAX_RELATIONSHIP_INTENTION * 0.6);
    }

    private int scoreGeographic(User currentUser, User candidate, Preference userPref, Preference candidatePref) {
        int score = 0;

        if (currentUser.getCountry() != null && candidate.getCountry() != null) {
            if (currentUser.getCountry().getId().equals(candidate.getCountry().getId())) {
                score += 4;
            } else if (currentUser.getCountry().getCode() != null
                    && currentUser.getCountry().getCode().equalsIgnoreCase(
                            candidate.getCountry().getCode())) {
                score += 4;
            }
        }

        if (currentUser.getCity() != null && candidate.getCity() != null
                && currentUser.getCity().equalsIgnoreCase(candidate.getCity())) {
            score += 3;
        }

        if (userPref != null && candidatePref != null) {
            Set<GeoScope> userScopes = new HashSet<>(userPref.getGeoScopes());
            Set<GeoScope> candidateScopes = new HashSet<>(candidatePref.getGeoScopes());
            Set<GeoScope> intersection = new HashSet<>(userScopes);
            intersection.retainAll(candidateScopes);
            if (!intersection.isEmpty()) {
                score += 3;
            }
        }

        return Math.min(score, MAX_GEOGRAPHIC);
    }

    private int scoreInterests(Preference userPref, Preference candidatePref) {
        if (userPref == null || candidatePref == null) return 0;

        List<String> userInterests = userPref.getInterests().stream()
                .map(String::toLowerCase).collect(Collectors.toList());
        List<String> candidateInterests = candidatePref.getInterests().stream()
                .map(String::toLowerCase).collect(Collectors.toList());

        if (userInterests.isEmpty() || candidateInterests.isEmpty()) return 0;

        long shared = userInterests.stream().filter(candidateInterests::contains).count();
        int total = Math.max(userInterests.size(), candidateInterests.size());

        return (int) Math.round((double) shared / total * MAX_INTERESTS);
    }

    private int scoreLifestyle(Preference userPref, Preference candidatePref) {
        if (userPref == null || candidatePref == null) return 0;

        List<String> userLifestyle = userPref.getLifestyle().stream()
                .map(String::toLowerCase).collect(Collectors.toList());
        List<String> candidateLifestyle = candidatePref.getLifestyle().stream()
                .map(String::toLowerCase).collect(Collectors.toList());

        if (userLifestyle.isEmpty() || candidateLifestyle.isEmpty()) return 0;

        long shared = userLifestyle.stream().filter(candidateLifestyle::contains).count();
        int total = Math.max(userLifestyle.size(), candidateLifestyle.size());

        return (int) Math.round((double) shared / total * MAX_LIFESTYLE);
    }

    private int scoreLanguages(User currentUser, User candidate) {
        if (currentUser.getLanguages() == null || candidate.getLanguages() == null) return 0;

        Set<String> userLangs = currentUser.getLanguages().stream()
                .map(l -> l.getName().toLowerCase()).collect(Collectors.toSet());
        Set<String> candidateLangs = candidate.getLanguages().stream()
                .map(l -> l.getName().toLowerCase()).collect(Collectors.toSet());

        if (userLangs.isEmpty() || candidateLangs.isEmpty()) return 0;

        Set<String> intersection = new HashSet<>(userLangs);
        intersection.retainAll(candidateLangs);

        int total = Math.max(userLangs.size(), candidateLangs.size());
        return (int) Math.round((double) intersection.size() / total * MAX_LANGUAGES);
    }

    private int scoreLongDistance(Preference userPref, Preference candidatePref) {
        if (userPref == null || candidatePref == null) return 0;

        boolean userOpen = userPref.getGeoScopes().stream().anyMatch(g ->
                g == GeoScope.DIASPORA || g == GeoScope.INTERCONTINENTAL
                        || g == GeoScope.CROSS_BORDER || g == GeoScope.GLOBAL);
        boolean candidateOpen = candidatePref.getGeoScopes().stream().anyMatch(g ->
                g == GeoScope.DIASPORA || g == GeoScope.INTERCONTINENTAL
                        || g == GeoScope.CROSS_BORDER || g == GeoScope.GLOBAL);

        if (userOpen && candidateOpen) return MAX_LONG_DISTANCE;
        if (userOpen || candidateOpen) return MAX_LONG_DISTANCE / 2;
        return 0;
    }

    private int scoreOtherPreferences(User currentUser, User candidate,
                                       Preference userPref, Preference candidatePref) {
        int score = 0;

        if (currentUser.getMaritalStatus() != null && candidate.getMaritalStatus() != null) {
            if (currentUser.getMaritalStatus() == candidate.getMaritalStatus()) {
                score += 5;
            }
        }

        if (userPref != null && candidatePref != null) {
            if (userPref.getWhatBringsYouHere() != null && candidatePref.getWhatBringsYouHere() != null) {
                if (userPref.getWhatBringsYouHere() == candidatePref.getWhatBringsYouHere()) {
                    score += 5;
                }
            }
        }

        int ageA = currentUser.getDob() != null ? java.time.Period.between(currentUser.getDob(), java.time.LocalDate.now()).getYears() : 0;
        int ageB = candidate.getDob() != null ? java.time.Period.between(candidate.getDob(), java.time.LocalDate.now()).getYears() : 0;
        int ageDiff = Math.abs(ageA - ageB);
        if (ageDiff <= 3) score += 5;
        else if (ageDiff <= 7) score += 3;
        else if (ageDiff <= 12) score += 1;

        if (userPref != null && candidatePref != null) {
            Set<GeoScope> userScopes = new HashSet<>(userPref.getGeoScopes());
            Set<GeoScope> candidateScopes = new HashSet<>(candidatePref.getGeoScopes());
            userScopes.retainAll(candidateScopes);
            score += Math.min(userScopes.size() * 2, 5);
        }

        return Math.min(score, MAX_OTHER_PREFERENCES);
    }

    /**
     * How much of the 100-point compatibility scale this member is even able to
     * earn with the profile they have supplied.
     *
     * <p>A category scores zero against everyone while the member has left the
     * relevant inputs blank, no matter who they are matched with. That is the
     * usual reason someone's matches look weak no matter who appears, so this
     * reports the ceiling per category plus the single next thing to fill in.
     * The Discover feed also hides anyone below the 60% floor, which makes an
     * incomplete profile show up as an empty feed — this is the explanation.
     */
    public Map<String, Object> selfAssessment(User user) {
        Preference pref = preferenceRepository.findByUserId(user.getId()).orElse(null);

        List<Map<String, Object>> categories = new ArrayList<>();
        int potential = 0;

        potential += addCategory(categories, "relationshipIntention", MAX_RELATIONSHIP_INTENTION,
                pref != null && !pref.getIntentions().isEmpty(),
                pref == null || pref.getIntentions().isEmpty()
                        ? "Choose what you are looking for (marriage, serious relationship, dating or friendship)"
                        : null);

        boolean hasGeo = user.getCountry() != null || (user.getCity() != null && !user.getCity().isBlank());
        potential += addCategory(categories, "geographicPreference", MAX_GEOGRAPHIC, hasGeo,
                hasGeo ? null : "Add your country and city");

        boolean hasScopes = pref != null && !pref.getGeoScopes().isEmpty();
        potential += addCategory(categories, "longDistancePreference", MAX_LONG_DISTANCE, hasScopes,
                hasScopes ? null : "Set how far you are open to travel");

        potential += addCategory(categories, "interests", MAX_INTERESTS,
                pref != null && !pref.getInterests().isEmpty(),
                pref == null || pref.getInterests().isEmpty() ? "Add at least a few interests" : null);

        potential += addCategory(categories, "lifestyle", MAX_LIFESTYLE,
                pref != null && !pref.getLifestyle().isEmpty(),
                pref == null || pref.getLifestyle().isEmpty() ? "Add your lifestyle habits" : null);

        boolean hasLanguages = user.getLanguages() != null && !user.getLanguages().isEmpty();
        potential += addCategory(categories, "languages", MAX_LANGUAGES, hasLanguages,
                hasLanguages ? null : "Add the languages you speak");

        boolean hasMarital = user.getMaritalStatus() != null;
        boolean hasDob = user.getDob() != null;
        boolean hasMotivation = pref != null && pref.getWhatBringsYouHere() != null;
        potential += addCategory(categories, "otherPreferences", MAX_OTHER_PREFERENCES,
                hasMarital && hasDob && hasMotivation,
                otherPreferencesHint(hasMarital, hasDob, hasMotivation));

        List<Map<String, Object>> missing = categories.stream()
                .filter(c -> Boolean.FALSE.equals(c.get("complete")))
                .toList();

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("categories", categories);
        result.put("maximumAchievable", Math.min(potential, TOTAL_MAX));
        result.put("completed", potential >= TOTAL_MAX);
        result.put("missingCount", missing.size());
        // Ordered by points at stake, so the highest-value fix is offered first.
        result.put("nextSteps", missing.stream()
                .sorted(Comparator.comparingInt((Map<String, Object> c) -> -(Integer) c.get("maximum")).reversed())
                .toList());
        return result;
    }

    private int addCategory(List<Map<String, Object>> categories, String key, int maximum,
                            boolean complete, String hint) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("key", key);
        row.put("maximum", maximum);
        row.put("complete", complete);
        row.put("pointsAtStake", maximum);
        row.put("hint", hint);
        categories.add(row);
        return complete ? maximum : 0;
    }

    private String otherPreferencesHint(boolean marital, boolean dob, boolean motivation) {
        if (marital && dob && motivation) {
            return null;
        }
        List<String> missing = new ArrayList<>();
        if (!marital) missing.add("marital status");
        if (!dob) missing.add("date of birth");
        if (!motivation) missing.add("what brings you here");
        return "Add your " + String.join(", ", missing);
    }
}
