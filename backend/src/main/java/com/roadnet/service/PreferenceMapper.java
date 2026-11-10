package com.roadnet.service;

import com.roadnet.dto.PreferenceResponse;
import com.roadnet.model.Preference;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class PreferenceMapper {

    public PreferenceResponse toResponse(Preference preference) {
        if (preference == null) {
            return null;
        }
        PreferenceResponse response = new PreferenceResponse();
        response.setPreferenceId(preference.getId());
        response.setIntentions(preference.getIntentions() == null ? List.of()
                : preference.getIntentions().stream().map(Enum::name).toList());
        response.setGeoScopes(preference.getGeoScopes() == null ? List.of()
                : preference.getGeoScopes().stream().map(Enum::name).toList());
        response.setWhatBringsYouHere(preference.getWhatBringsYouHere() == null ? null
                : preference.getWhatBringsYouHere().name());
        response.setInterests(preference.getInterests());
        response.setLifestyle(preference.getLifestyle());
        response.setDiasporaLive(preference.getDiasporaLive());
        response.setDiasporaOrigin(preference.getDiasporaOrigin());
        response.setDiasporaConnect(preference.getDiasporaConnect());
        response.setIntercontinentalMode(preference.getIntercontinentalMode());
        return response;
    }
}