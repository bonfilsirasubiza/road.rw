package com.roadnet.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record PassportTripRequest(
        @NotNull(message = "Destination country is required") Long destinationCountryId,
        @Size(max = 100, message = "City must be at most 100 characters") String destinationCity,
        @NotNull(message = "Arrival date is required") LocalDate arrivalDate,
        LocalDate departureDate,
        @Size(max = 280, message = "Note must be at most 280 characters") String note
) {
}
