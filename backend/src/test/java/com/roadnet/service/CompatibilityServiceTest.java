package com.roadnet.service;

import com.roadnet.dto.CompatibilityResult;
import com.roadnet.model.Country;
import com.roadnet.model.Language;
import com.roadnet.model.Preference;
import com.roadnet.model.User;
import com.roadnet.model.enums.BringYouHere;
import com.roadnet.model.enums.GeoScope;
import com.roadnet.model.enums.Intention;
import com.roadnet.model.enums.MaritalStatus;
import com.roadnet.repository.PreferenceRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class CompatibilityServiceTest {

    private static final int BASELINE = 30;
    private static final int TOTAL_MAX = 100;

    private PreferenceRepository preferenceRepository;
    private CompatibilityService service;

    @BeforeEach
    void setUp() {
        preferenceRepository = mock(PreferenceRepository.class);
        when(preferenceRepository.findByUserId(any())).thenReturn(Optional.empty());
        when(preferenceRepository.findByUserIdIn(any())).thenReturn(List.of());
        service = new CompatibilityService(preferenceRepository);
    }

    private static User user(Long id) {
        User u = new User();
        u.setId(id);
        return u;
    }

    private CompatibilityResult score(User a, User b) {
        return service.calculate(a, b);
    }

    @Test
    void profilesWithNothingInCommonScoreTheBaselineRatherThanZero() {
        User u1 = user(1L);
        User u2 = user(2L);
        u1.setDob(LocalDate.now().minusYears(30));
        u2.setDob(LocalDate.now().minusYears(70));

        assertThat(service.calculate(u1, u2).getPercentage()).isEqualTo(BASELINE);
    }

    @Test
    void emptyProfilesNeverScoreBelowTheBaseline() {
        assertThat(score(user(1L), user(2L)).getPercentage()).isGreaterThanOrEqualTo(BASELINE);
    }

    @Test
    void baselineIsReportedAsItsOwnBreakdownRow() {
        CompatibilityResult result = score(user(1L), user(2L));

        assertThat(result.getBreakdown()).containsKey("baseline");
        CompatibilityResult.CategoryScore baseline = result.getBreakdown().get("baseline");
        assertThat(baseline.getScore()).isEqualTo(BASELINE);
        assertThat(baseline.getMaximum()).isEqualTo(BASELINE);
    }

    @Test
    void baselineOffsetsTheCategoryScores() {
        Preference pref = new Preference();
        pref.setUserId(2L);
        pref.setIntentions(List.of(Intention.MARRIAGE));
        pref.setGeoScopes(List.of(GeoScope.LOCAL));
        pref.setInterests(List.of("reading"));
        pref.setLifestyle(List.of("quiet"));
        pref.setWhatBringsYouHere(BringYouHere.MARRIAGE_PARTNER);
        when(preferenceRepository.findByUserId(1L)).thenReturn(Optional.empty());
        when(preferenceRepository.findByUserId(2L)).thenReturn(Optional.of(pref));

        CompatibilityResult withBaseline = service.calculate(user(1L), user(2L));
        int categories = withBaseline.getBreakdown().entrySet().stream()
                .filter(e -> !e.getKey().equals("baseline"))
                .mapToInt(e -> e.getValue().getScore())
                .sum();

        assertThat(withBaseline.getPercentage()).isEqualTo(BASELINE + categories);
        // Marriage intention against an absent preference earns nothing, so the
        // only lift here comes from shared lifestyle/geo scoring.
        assertThat(withBaseline.getPercentage()).isGreaterThanOrEqualTo(BASELINE);
    }

    @Test
    void heavilyAlignedProfilesStillCapAtOneHundred() {
        Preference a = new Preference();
        a.setUserId(1L);
        a.setIntentions(List.of(Intention.MARRIAGE));
        a.setGeoScopes(List.of(GeoScope.LOCAL, GeoScope.GLOBAL));
        a.setInterests(List.of("reading", "travel"));
        a.setLifestyle(List.of("quiet"));
        a.setWhatBringsYouHere(BringYouHere.MARRIAGE_PARTNER);

        Preference b = new Preference();
        b.setUserId(2L);
        b.setIntentions(List.of(Intention.MARRIAGE));
        b.setGeoScopes(List.of(GeoScope.LOCAL, GeoScope.GLOBAL));
        b.setInterests(List.of("reading", "travel"));
        b.setLifestyle(List.of("quiet"));
        b.setWhatBringsYouHere(BringYouHere.MARRIAGE_PARTNER);

        User u1 = user(1L);
        User u2 = user(2L);
        Country shared = new Country("Rwanda", "RW", "");
        shared.setId(1L);
        u1.setCountry(shared);
        u2.setCountry(shared);
        u1.setCity("Kigali");
        u2.setCity("Kigali");
        u1.setDob(LocalDate.now().minusYears(30));
        u2.setDob(LocalDate.now().minusYears(31));
        u1.setMaritalStatus(MaritalStatus.SINGLE);
        u2.setMaritalStatus(MaritalStatus.SINGLE);
        Language kinyarwanda = new Language("Kinyarwanda", "rw");
        u1.setLanguages(List.of(kinyarwanda));
        u2.setLanguages(List.of(kinyarwanda));

        when(preferenceRepository.findByUserId(1L)).thenReturn(Optional.of(a));
        when(preferenceRepository.findByUserId(2L)).thenReturn(Optional.of(b));

        assertThat(service.calculate(u1, u2).getPercentage()).isEqualTo(TOTAL_MAX);
    }

    @Test
    void percentageNeverDropsBelowTheBaseline() {
        Preference a = new Preference();
        a.setUserId(1L);
        a.setIntentions(List.of(Intention.MARRIAGE));
        a.setInterests(List.of("reading"));
        a.setLifestyle(List.of("quiet"));

        Preference b = new Preference();
        b.setUserId(2L);
        b.setIntentions(List.of(Intention.FRIENDSHIP));
        b.setInterests(List.of("football"));
        b.setLifestyle(List.of("loud"));

        User u1 = user(1L);
        User u2 = user(2L);
        u1.setDob(LocalDate.now().minusYears(30));
        u2.setDob(LocalDate.now().minusYears(60));

        when(preferenceRepository.findByUserId(1L)).thenReturn(Optional.of(a));
        when(preferenceRepository.findByUserId(2L)).thenReturn(Optional.of(b));

        assertThat(service.calculate(u1, u2).getPercentage()).isGreaterThanOrEqualTo(BASELINE);
    }

    @Test
    void batchScoringAppliesTheSameBaselineAsSingleScoring() {
        Preference a = new Preference();
        a.setUserId(1L);
        a.setIntentions(List.of(Intention.MARRIAGE));
        when(preferenceRepository.findByUserIdIn(any())).thenReturn(List.of(a));

        User u1 = user(1L);
        User u2 = user(2L);
        u1.setDob(LocalDate.now().minusYears(30));
        u2.setDob(LocalDate.now().minusYears(70));

        assertThat(service.calculateForUsers(u1, List.of(u2)).get(2L).getPercentage())
                .isEqualTo(BASELINE)
                .isEqualTo(service.calculate(u1, u2).getPercentage());
    }
}