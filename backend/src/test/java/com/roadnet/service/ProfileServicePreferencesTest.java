package com.roadnet.service;

import com.roadnet.dto.CompleteProfileRequest;
import com.roadnet.dto.UpdatePreferencesRequest;
import com.roadnet.dto.UserResponse;
import com.roadnet.model.Preference;
import com.roadnet.model.User;
import com.roadnet.model.enums.GeoScope;
import com.roadnet.model.enums.Intention;
import com.roadnet.repository.CountryRepository;
import com.roadnet.repository.InterestRepository;
import com.roadnet.repository.LanguageRepository;
import com.roadnet.repository.PreferenceRepository;
import com.roadnet.repository.ProfileMediaRepository;
import com.roadnet.repository.UserRepository;
import com.roadnet.rewards.service.RewardsCoreService;
import com.roadnet.service.trust.ContactValidationService;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ProfileServicePreferencesTest {

    private final UserRepository userRepository = mock(UserRepository.class);
    private final PreferenceRepository preferenceRepository = mock(PreferenceRepository.class);
    private final UserMapper userMapper = mock(UserMapper.class);
    private final PreferenceMapper preferenceMapper = new PreferenceMapper();

    private ProfileService service() {
        return new ProfileService(
                userRepository,
                preferenceRepository,
                mock(CountryRepository.class),
                mock(LanguageRepository.class),
                mock(InterestRepository.class),
                userMapper,
                preferenceMapper,
                mock(ProfileMediaRepository.class),
                mock(RewardsCoreService.class),
                mock(ContactValidationService.class));
    }

    private void stubUser(long id) {
        User user = new User();
        user.setId(id);
        when(userRepository.findById(id)).thenReturn(Optional.of(user));
        when(userMapper.toResponse(any(User.class))).thenReturn(new UserResponse());
    }

    @Test
    void createsPreferenceWithDefaultScopeWhenMemberHasNoneYet() {
        stubUser(1L);
        when(preferenceRepository.findByUserId(1L)).thenReturn(Optional.empty());
        when(preferenceRepository.save(any(Preference.class))).thenAnswer(inv -> inv.getArgument(0));

        UpdatePreferencesRequest request = new UpdatePreferencesRequest(
                List.of(), List.of(Intention.FRIENDSHIP), "United Kingdom", null, null, null);

        var response = service().updatePreferences(1L, request);

        assertThat(response.getPreference().getGeoScopes()).isEmpty();
        assertThat(response.getPreference().getIntentions()).containsExactly("FRIENDSHIP");
        assertThat(response.getPreference().getDiasporaLive()).isEqualTo("United Kingdom");

        var captor = org.mockito.ArgumentCaptor.forClass(Preference.class);
        verify(preferenceRepository).save(captor.capture());
        Preference persisted = captor.getValue();
        assertThat(persisted.getUserId()).isEqualTo(1L);
        assertThat(persisted.getGeoScope()).isEqualTo(GeoScope.LOCAL);
    }

    @Test
    void updatesProvidedFieldsAndLeavesInterestsUntouched() {
        stubUser(2L);
        Preference existing = new Preference();
        existing.setId(9L);
        existing.setUserId(2L);
        existing.setGeoScope(GeoScope.LOCAL);
        existing.setGeoScopes(new java.util.ArrayList<>(List.of(GeoScope.LOCAL)));
        existing.setIntentions(new java.util.ArrayList<>(List.of(Intention.DATING)));
        existing.setInterests(new java.util.ArrayList<>(List.of("Music")));
        existing.setLifestyle(new java.util.ArrayList<>(List.of("Active")));
        existing.setDiasporaLive("Canada");
        when(preferenceRepository.findByUserId(2L)).thenReturn(Optional.of(existing));
        when(preferenceRepository.save(any(Preference.class))).thenAnswer(inv -> inv.getArgument(0));

        UpdatePreferencesRequest request = new UpdatePreferencesRequest(
                List.of(GeoScope.DIASPORA, GeoScope.INTERCONTINENTAL),
                List.of(Intention.DIASPORA_CONNECTION),
                null,
                "Ghana",
                "people from Ghana",
                null);

        var response = service().updatePreferences(2L, request);

        assertThat(response.getPreference().getGeoScopes())
                .containsExactly("DIASPORA", "INTERCONTINENTAL");
        assertThat(response.getPreference().getIntentions()).containsExactly("DIASPORA_CONNECTION");
        assertThat(response.getPreference().getDiasporaOrigin()).isEqualTo("Ghana");
        assertThat(response.getPreference().getDiasporaConnect()).isEqualTo("people from Ghana");
        assertThat(response.getPreference().getDiasporaLive()).isNull();
        assertThat(response.getPreference().getInterests()).containsExactly("Music");
        assertThat(response.getPreference().getLifestyle()).containsExactly("Active");

        var captor = org.mockito.ArgumentCaptor.forClass(Preference.class);
        verify(preferenceRepository).save(captor.capture());
        assertThat(captor.getValue().getGeoScope()).isEqualTo(GeoScope.DIASPORA);
    }
}
