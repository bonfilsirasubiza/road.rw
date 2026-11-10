package com.roadnet.controller;

import com.roadnet.exception.ApiException;
import com.roadnet.marketplace.repository.ExperienceRepository;
import com.roadnet.model.City;
import com.roadnet.model.Country;
import com.roadnet.model.User;
import com.roadnet.model.enums.SubscriptionTier;
import com.roadnet.repository.CityRepository;
import com.roadnet.repository.CountryRepository;
import com.roadnet.repository.UserRepository;
import com.roadnet.repository.provider.ProviderProfileRepository;
import com.roadnet.rewards.repository.RoadEventRepository;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.HubMembershipService;
import com.roadnet.service.HubJoinRequestService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * ROAD KIGALI / ROAD HUYE / ... city hubs (ROAD-NET-STRATEGY-DOC §9).
 * Each city hub aggregates People + Events + Experiences + Businesses + Rewards.
 */
@RestController
@RequestMapping("/api/cities")
public class CityHubController {

    private final UserRepository userRepository;
    private final RoadEventRepository eventRepository;
    private final ExperienceRepository experienceRepository;
    private final ProviderProfileRepository profileRepository;
    private final HubMembershipService membershipService;
    private final CityRepository cityRepository;
    private final CountryRepository countryRepository;
    private final HubJoinRequestService joinRequests;

    public CityHubController(UserRepository userRepository,
                             RoadEventRepository eventRepository,
                             ExperienceRepository experienceRepository,
                             ProviderProfileRepository profileRepository,
                             HubMembershipService membershipService,
                             CityRepository cityRepository,
                             CountryRepository countryRepository,
                             HubJoinRequestService joinRequests) {
        this.userRepository = userRepository;
        this.eventRepository = eventRepository;
        this.experienceRepository = experienceRepository;
        this.profileRepository = profileRepository;
        this.membershipService = membershipService;
        this.cityRepository = cityRepository;
        this.countryRepository = countryRepository;
        this.joinRequests = joinRequests;
    }

    private static final String[] HUBS = HubMembershipService.HUBS.toArray(new String[0]);

    /** Current user id, or null for an anonymous caller. */
    private Long currentUserId() {
        User me = CurrentUser.get();
        return me == null ? null : me.getId();
    }

    /**
     * A hub's member count: everyone who lives in the city plus everyone who
     * explicitly joined the hub, counted once each so a local who joins is not
     * double-counted.
     */
    private long memberCount(String city) {
        Set<Long> ids = new HashSet<>();
        for (User u : userRepository.findByCityIgnoreCase(city)) ids.add(u.getId());
        ids.addAll(membershipService.memberUserIds(city));
        return ids.size();
    }

    @GetMapping("/hubs")
    public List<Map<String, Object>> hubs() {
        Long uid = currentUserId();
        Set<String> joined = membershipService.joinedCities(uid);
        List<Map<String, Object>> rows = new ArrayList<>();
        for (String city : HUBS) {
            long rewardPoints = userRepository.findByCityIgnoreCase(city).stream()
                    .mapToLong(User::getPointsBalance).sum();
            Map<String, Object> r = new LinkedHashMap<>();
            r.put("name", city);
            // The list count and the detail tab must agree: both use the same
            // "upcoming" predicate so a tile can never read 5 while the tab is empty.
            r.put("country", countryOf(city));
            r.put("people", memberCount(city));
            r.put("events", upcomingEvents(city).size());
            r.put("experiences", experienceRepository.countByActiveTrueAndCityIgnoreCase(city));
            r.put("businesses", profileRepository.findByCityIgnoreCase(city).size());
            r.put("rewardPoints", rewardPoints);
            r.put("joined", joined.contains(city));
            rows.add(r);
        }
        return rows;
    }

    private String countryOf(String city) {
        return cityRepository.findFirstByNameIgnoreCase(city)
                .map(City::getCountry)
                .map(c -> c.getName())
                .orElse(null);
    }

    /** The single "upcoming" definition shared by the hub list and the events tab. */
    private List<com.roadnet.rewards.model.RoadEvent> upcomingEvents(String city) {
        return eventRepository.findByActiveTrueAndCityIgnoreCaseOrderByStartsAtAsc(city).stream()
                .filter(e -> e.getStartsAt() == null || e.getStartsAt().isAfter(java.time.LocalDateTime.now()))
                .collect(Collectors.toList());
    }

    /**
     * Request to join the hub for the current user. Joining now requires Super
     * Admin approval: this creates a PENDING request and does NOT grant
     * membership yet (joined stays false). A SUPER_ADMIN approving it via
     * /api/admin/hub-requests materialises the real membership.
     */
    @PostMapping("/hubs/{city}/join")
    public Map<String, Object> joinHub(@PathVariable String city) {
        Long uid = requireUserId();
        Map<String, Object> req = joinRequests.requestJoin(uid, city);
        Map<String, Object> out = membership(city, false, memberCount(city));
        out.put("requestId", req.get("id"));
        out.put("status", req.get("status"));
        out.put("pendingApproval", true);
        return out;
    }

    /** Leave the hub for the current user. Idempotent. */
    @DeleteMapping("/hubs/{city}/join")
    public Map<String, Object> leaveHub(@PathVariable String city) {
        Long uid = requireUserId();
        membershipService.leave(uid, city);
        return membership(city, false, memberCount(city));
    }

    /**
     * Create a new community hub. Requires a paid subscription (non-FREE tier).
     * Creation fee is charged from settings.
     */
    @PostMapping("/hubs/communities")
    public Map<String, Object> createCommunity(@RequestBody Map<String, Object> body) {
        Long uid = requireUserId();
        User user = userRepository.findById(uid)
                .orElseThrow(() -> new ApiException("Member not found", HttpStatus.NOT_FOUND));
        if (user.getSubscriptionTier() == null || user.getSubscriptionTier() == SubscriptionTier.FREE) {
            throw new ApiException("Creating a community requires a paid subscription.",
                    HttpStatus.PAYMENT_REQUIRED);
        }
        String name = (String) body.get("name");
        if (name == null || name.isBlank()) {
            throw new ApiException("Community name is required", HttpStatus.BAD_REQUEST);
        }
        if (cityRepository.findFirstByNameIgnoreCase(name).isPresent()) {
            throw new ApiException("A community with that name already exists.",
                    HttpStatus.CONFLICT);
        }
        Country country = countryRepository.findByNameIgnoreCase("Rwanda")
                .orElseThrow(() -> new ApiException("Country not found", HttpStatus.NOT_FOUND));
        City c = new City();
        c.setName(name);
        c.setCountry(country);
        cityRepository.save(c);
        return Map.of("id", c.getId(), "name", c.getName(), "city", c.getName(),
                "status", "created", "message", "Community created successfully");
    }

    /** The canonical cities the current user belongs to. */
    @GetMapping("/hubs/joined")
    public Set<String> joinedHubs() {
        return membershipService.joinedCities(requireUserId());
    }

    private Map<String, Object> membership(String rawCity, boolean joined, long members) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("city", membershipService.canonical(rawCity));
        m.put("joined", joined);
        m.put("members", members);
        return m;
    }

    private Long requireUserId() {
        Long uid = currentUserId();
        if (uid == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        return uid;
    }

    @GetMapping("/{city}/people")
    public List<Map<String, Object>> people(@PathVariable String city) {
        List<User> people = userRepository.findByCityIgnoreCase(city);
        return people.stream()
                .filter(u -> u.isProfileCompleted() && u.isDiscoverable() && u.isShowProfileInDiscover())
                .map(this::toSafeSummary)
                .collect(Collectors.toList());
    }

    /** Upcoming Road Events for a hub — what a member clicking the hub's "events" tile expects. */
    @GetMapping("/{city}/events")
    public List<Map<String, Object>> events(@PathVariable String city) {
        return upcomingEvents(city).stream()
                .map(this::toEvent)
                .collect(Collectors.toList());
    }

    /** Bookable marketplace Experiences for a hub. */
    @GetMapping("/{city}/experiences")
    public List<Map<String, Object>> experiences(@PathVariable String city) {
        return experienceRepository.findByActiveTrueAndCityIgnoreCaseOrderByCreatedAtDesc(city).stream()
                .map(this::toExperience)
                .collect(Collectors.toList());
    }

    /** Businesses operating in a hub. */
    @GetMapping("/{city}/businesses")
    public List<Map<String, Object>> businesses(@PathVariable String city) {
        return profileRepository.findByCityIgnoreCase(city).stream()
                .map(p -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", p.getId());
                    m.put("businessName", p.getBusinessName());
                    m.put("city", p.getCity());
                    m.put("status", p.getStatus() == null ? null : p.getStatus().name());
                    m.put("verificationLevel",
                            p.getVerificationLevel() == null ? null : p.getVerificationLevel().name());
                    m.put("categories", p.getCategoriesOffered());
                    return m;
                })
                .collect(Collectors.toList());
    }

    /**
     * The full hub: people, events, experiences and businesses in one call, so
     * clicking a hub card can render every tab without extra round trips.
     */
    @GetMapping("/{city}")
    public Map<String, Object> hub(@PathVariable String city) {
        Long uid = currentUserId();
        Map<String, Object> hub = new LinkedHashMap<>();
        hub.put("city", city);
        hub.put("memberCount", memberCount(city));
        hub.put("joined", membershipService.isMember(uid, city));
        hub.put("people", people(city));
        hub.put("events", events(city));
        hub.put("experiences", experiences(city));
        hub.put("businesses", businesses(city));
        return hub;
    }

    private Map<String, Object> toEvent(com.roadnet.rewards.model.RoadEvent e) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", e.getId());
        m.put("title", e.getTitle());
        m.put("description", e.getDescription());
        m.put("city", e.getCity());
        m.put("venue", e.getVenue());
        m.put("address", e.getAddress());
        m.put("category", e.getCategory() == null ? null : e.getCategory().name());
        m.put("hostName", e.getHostName());
        m.put("startsAt", e.getStartsAt());
        m.put("endsAt", e.getEndsAt());
        m.put("price", e.getPrice());
        m.put("capacity", e.getCapacity());
        m.put("pointsAward", e.getPointsAward());
        m.put("challenge", e.getChallenge());
        m.put("premium", e.isPremium());
        m.put("exclusive", e.isExclusive());
        m.put("sponsor", e.getSponsor() == null ? null : e.getSponsor().getBusinessName());
        m.put("sponsorLevel", e.getSponsorLevel() == null ? null : e.getSponsorLevel().name());
        return m;
    }

    private Map<String, Object> toExperience(com.roadnet.marketplace.model.Experience x) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", x.getId());
        m.put("providerUserId", x.getProviderUserId());
        m.put("title", x.getTitle());
        m.put("description", x.getDescription());
        m.put("city", x.getCity());
        m.put("address", x.getAddress());
        m.put("price", x.getPriceRwf());
        m.put("capacity", x.getCapacity());
        m.put("category", x.getCategory() == null ? null : x.getCategory().name());
        m.put("createdAt", x.getCreatedAt());
        m.put("providerName", userRepository.findById(x.getProviderUserId())
                .map(User::getDisplayName).orElse(null));
        return m;
    }

    private Map<String, Object> toSafeSummary(User u) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", u.getId());
        m.put("displayName", u.getDisplayName());
        m.put("profileImage", u.shouldHidePhotos() ? null : u.getProfileImage());
        m.put("profession", u.getProfession());
        m.put("gender", u.getGender() != null ? u.getGender().name() : null);
        m.put("city", u.getCity());
        m.put("country", u.getCountry() != null ? u.getCountry().getName() : null);
        m.put("nationality", u.getNationality());
        m.put("verified", u.isVerified());
        m.put("verificationLevel", u.getVerificationLevel() != null ? u.getVerificationLevel().name() : null);
        m.put("pointsBalance", u.getPointsBalance());
        return m;
    }
}
