package com.roadnet.dto;

import com.roadnet.model.enums.GeoScope;
import com.roadnet.model.enums.Intention;
import jakarta.validation.constraints.Size;

import java.util.List;

public record UpdatePreferencesRequest(
        @Size(max = 20, message = "At most 20 geo scopes") List<GeoScope> geoScopes,
        @Size(max = 9, message = "At most 9 intentions") List<Intention> intentions,
        @Size(max = 100, message = "Diaspora location must be at most 100 characters") String diasporaLive,
        @Size(max = 100, message = "Diaspora origin must be at most 100 characters") String diasporaOrigin,
        @Size(max = 100, message = "Diaspora connect must be at most 100 characters") String diasporaConnect,
        @Size(max = 50, message = "Intercontinental mode must be at most 50 characters") String intercontinentalMode
) {
}
