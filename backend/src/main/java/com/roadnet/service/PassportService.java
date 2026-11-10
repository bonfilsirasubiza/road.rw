package com.roadnet.service;

import com.roadnet.dto.PassportTripRequest;
import com.roadnet.dto.PassportTripResponse;
import com.roadnet.exception.ApiException;
import com.roadnet.model.Connection;
import com.roadnet.model.Country;
import com.roadnet.model.PassportTrip;
import com.roadnet.model.User;
import com.roadnet.model.enums.NotificationType;
import com.roadnet.model.enums.SubscriptionTier;
import com.roadnet.repository.ConnectionRepository;
import com.roadnet.repository.ConnectionRepository;
import com.roadnet.repository.CountryRepository;
import com.roadnet.repository.PassportTripRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * "I am Coming" (Passport) travel mode. Reserved for Gold and Platinum
 * subscribers — Free and Plus members cannot announce a destination. A member
 * announces a destination and dates; while the trip is upcoming or in progress,
 * discovery treats that destination as the member's temporary location.
 */
@Service
public class PassportService {

    private final PassportTripRepository tripRepository;
    private final CountryRepository countryRepository;
    private final AccessFormulaService accessFormula;
    private final ConnectionRepository connectionRepository;
    private final NotificationService notificationService;

    public PassportService(PassportTripRepository tripRepository,
                           CountryRepository countryRepository,
                           AccessFormulaService accessFormula,
                           ConnectionRepository connectionRepository,
                           NotificationService notificationService) {
        this.tripRepository = tripRepository;
        this.countryRepository = countryRepository;
        this.accessFormula = accessFormula;
        this.connectionRepository = connectionRepository;
        this.notificationService = notificationService;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> status(Long userId) {
        User user = accessFormula.requireUser(userId);
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("available", hasPassport(user));
        PassportTrip trip = tripRepository.findByUserId(userId).orElse(null);
        result.put("trip", trip == null ? null : toResponse(trip));
        return result;
    }

    @Transactional
    public PassportTripResponse setTrip(Long userId, PassportTripRequest request) {
        User user = accessFormula.requireUser(userId);
        accessFormula.require(hasPassport(user), "Passport / \"I am Coming\"");

        Country country = countryRepository.findById(request.destinationCountryId())
                .orElseThrow(() -> new ApiException("Destination country not found", HttpStatus.NOT_FOUND));

        LocalDate today = LocalDate.now();
        LocalDate arrival = request.arrivalDate();
        LocalDate departure = request.departureDate();
        if (arrival == null) {
            throw new ApiException("Arrival date is required", HttpStatus.BAD_REQUEST);
        }
        if (departure != null && departure.isBefore(arrival)) {
            throw new ApiException("Departure date cannot be before the arrival date", HttpStatus.BAD_REQUEST);
        }
        if (departure == null && arrival.isBefore(today)) {
            throw new ApiException("Arrival date cannot be in the past", HttpStatus.BAD_REQUEST);
        }
        if (departure != null && departure.isBefore(today)) {
            throw new ApiException("This trip is already over — pick upcoming dates", HttpStatus.BAD_REQUEST);
        }

        PassportTrip trip = tripRepository.findByUserId(userId).orElseGet(PassportTrip::new);
        trip.setUserId(userId);
        trip.setDestinationCountryId(country.getId());
        trip.setDestinationCity(blankToNull(request.destinationCity()));
        trip.setArrivalDate(arrival);
        trip.setDepartureDate(departure);
        trip.setNote(blankToNull(request.note()));
        trip.setActive(true);
        PassportTrip saved = tripRepository.save(trip);
        notifyConnectionsOfTripUpdate(user, saved, country);
        return toResponse(saved);
    }

    /**
     * Everyone the member is connected to is told where they are going, and the
     * notification deep-links straight to that member's profile.
     */
    private void notifyConnectionsOfTripUpdate(User user, PassportTrip trip, Country country) {
        String actor = user.getDisplayName() == null || user.getDisplayName().isBlank()
                ? "A member you are connected to"
                : user.getDisplayName();
        String where = java.util.stream.Stream.of(blankToNull(trip.getDestinationCity()), country == null ? null : country.getName())
                .filter(java.util.Objects::nonNull)
                .collect(java.util.stream.Collectors.joining(", "));
        String title = actor + " updated their Passport";
        String body = where.isEmpty()
                ? actor + " is now sharing a travel update."
                : actor + " is heading to " + where + ".";

        // One notification per person, not per connection row: the same member can
        // legitimately appear on both sides of a pair, and nobody should be told
        // about a trip update twice.
        java.util.Set<Long> alreadyNotified = new java.util.LinkedHashSet<>();
        for (Connection connection : connectionRepository.findActiveByUserOrderByCreatedAtDesc(user.getId())) {
            Long recipientId = user.getId().equals(connection.getUserAId())
                    ? connection.getUserBId()
                    : connection.getUserAId();
            if (recipientId == null || recipientId.equals(user.getId()) || !alreadyNotified.add(recipientId)) {
                continue;
            }
            notificationService.createNotification(recipientId, NotificationType.PASSPORT_UPDATED,
                    title, body, user.getId(), NotificationAction.member(user.getId()));
        }
    }

    @Transactional
    public void clear(Long userId) {
        tripRepository.findByUserId(userId).ifPresent(tripRepository::delete);
    }

    @Transactional(readOnly = true)
    public PassportTripResponse activeTripFor(Long userId) {
        if (userId == null) {
            return null;
        }
        PassportTrip trip = tripRepository.findByUserId(userId).orElse(null);
        return trip != null && isLive(trip, LocalDate.now()) ? toResponse(trip) : null;
    }

    /**
     * Active trips for a set of members, keyed by user id — used to enrich discovery
     * candidates without an N+1 query per candidate.
     */
    @Transactional(readOnly = true)
    public Map<Long, PassportTripResponse> activeTrips(Collection<Long> userIds) {
        if (userIds == null || userIds.isEmpty()) {
            return Map.of();
        }
        LocalDate today = LocalDate.now();
        List<PassportTrip> trips = tripRepository.findByUserIdInAndActiveTrue(userIds);
        return trips.stream()
                .filter(t -> isLive(t, today))
                .collect(Collectors.toMap(PassportTrip::getUserId, this::toResponse, (a, b) -> a));
    }

    private boolean hasPassport(User user) {
        SubscriptionTier tier = accessFormula.normalize(user.getSubscriptionTier());
        return tier == SubscriptionTier.GOLD || tier == SubscriptionTier.PLATINUM;
    }

    /** A trip still counts as the member's location while upcoming or in progress. */
    private boolean isLive(PassportTrip trip, LocalDate today) {
        if (!trip.isActive() || trip.getArrivalDate() == null) {
            return false;
        }
        return trip.getDepartureDate() != null
                ? !trip.getDepartureDate().isBefore(today)
                : !trip.getArrivalDate().isBefore(today);
    }

    private PassportTripResponse toResponse(PassportTrip trip) {
        Country country = countryRepository.findById(trip.getDestinationCountryId()).orElse(null);
        LocalDate today = LocalDate.now();
        boolean currentlyTraveling = trip.isActive()
                && !trip.getArrivalDate().isAfter(today)
                && (trip.getDepartureDate() == null || !trip.getDepartureDate().isBefore(today));
        boolean upcoming = trip.isActive() && trip.getArrivalDate().isAfter(today);
        long daysUntil = ChronoUnit.DAYS.between(today, trip.getArrivalDate());
        return new PassportTripResponse(
                trip.getId(),
                trip.getDestinationCountryId(),
                country == null ? null : country.getName(),
                trip.getDestinationCity(),
                trip.getArrivalDate(),
                trip.getDepartureDate(),
                trip.getNote(),
                trip.isActive(),
                currentlyTraveling,
                upcoming,
                daysUntil);
    }

    private static String blankToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
