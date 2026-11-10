package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.HubMembership;
import com.roadnet.repository.HubMembershipRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/**
 * Membership in the named city hubs (ROAD KIGALI, ROAD HUYE, ...).
 *
 * <p>A hub is identified by its city name. Callers may pass any casing; the
 * service canonicalises it against {@link #HUBS} so the same hub is always the
 * same row. Unknown cities are rejected rather than silently creating hubs.
 */
@Service
public class HubMembershipService {

    /** The hubs the platform runs. Order is the display order on /hubs. */
    public static final List<String> HUBS = List.of(
            "Kigali", "Huye", "Musanze", "Rubavu", "Kampala", "Nairobi", "Dar es Salaam");

    private final HubMembershipRepository memberships;

    public HubMembershipService(HubMembershipRepository memberships) {
        this.memberships = memberships;
    }

    /** Canonical name of a known hub, or 404 when the city is not a hub. */
    public String canonical(String city) {
        if (city == null || city.isBlank()) {
            throw new ApiException("City is required", HttpStatus.BAD_REQUEST);
        }
        String trimmed = city.trim();
        for (String hub : HUBS) {
            if (hub.equalsIgnoreCase(trimmed)) return hub;
        }
        throw new ApiException("Unknown city hub: " + city, HttpStatus.NOT_FOUND);
    }

    /** True when the user already belongs to the hub. Null user is never a member. */
    public boolean isMember(Long userId, String city) {
        return userId != null && memberships.existsByUserIdAndCityIgnoreCase(userId, city);
    }

    /** The canonical cities this user belongs to. */
    public Set<String> joinedCities(Long userId) {
        Set<String> cities = new LinkedHashSet<>();
        if (userId == null) return cities;
        for (HubMembership m : memberships.findByUserId(userId)) {
            cities.add(m.getCity());
        }
        return cities;
    }

    /**
     * Join a hub. Idempotent: joining twice never double-counts. Returns the
     * number of explicit memberships the hub has after the change.
     */
    @Transactional
    public long join(Long userId, String rawCity) {
        String city = canonical(rawCity);
        if (!memberships.existsByUserIdAndCityIgnoreCase(userId, city)) {
            HubMembership m = new HubMembership();
            m.setUserId(userId);
            m.setCity(city);
            memberships.save(m);
        }
        return memberships.countByCityIgnoreCase(city);
    }

    /** Leave a hub. Idempotent: leaving a hub you are not in is a no-op. */
    @Transactional
    public long leave(Long userId, String rawCity) {
        String city = canonical(rawCity);
        memberships.deleteByUserIdAndCityIgnoreCase(userId, city);
        return memberships.countByCityIgnoreCase(city);
    }

    /** How many explicit memberships the hub has. */
    public long membershipCount(String city) {
        return memberships.countByCityIgnoreCase(city);
    }

    /** User ids that explicitly joined the hub. */
    public Set<Long> memberUserIds(String city) {
        Set<Long> ids = new LinkedHashSet<>();
        for (HubMembership m : memberships.findByCityIgnoreCase(city)) {
            ids.add(m.getUserId());
        }
        return ids;
    }
}
