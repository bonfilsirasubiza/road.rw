package com.roadnet.dto;

import java.time.LocalDate;

public record PassportTripResponse(
        Long id,
        Long destinationCountryId,
        String destinationCountry,
        String destinationCity,
        LocalDate arrivalDate,
        LocalDate departureDate,
        String note,
        boolean active,
        boolean currentlyTraveling,
        boolean upcoming,
        long daysUntilArrival
) {
}
