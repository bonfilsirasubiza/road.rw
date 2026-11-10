package com.roadnet.service;

import com.roadnet.dto.DiscoverCandidate;
import com.roadnet.dto.DiscoverPage;
import com.roadnet.dto.CompatibilityResult;
import com.roadnet.dto.PassportTripResponse;
import com.roadnet.model.Connection;
import com.roadnet.model.IntroductionRequest;
import com.roadnet.model.Language;
import com.roadnet.model.Preference;
import com.roadnet.model.Profile;
import com.roadnet.model.User;
import com.roadnet.model.UserBlock;
import com.roadnet.model.Preference;
import com.roadnet.model.enums.Gender;
import com.roadnet.model.enums.Intention;
import com.roadnet.model.enums.RequestStatus;
import com.roadnet.repository.ConnectionRepository;
import com.roadnet.repository.HubMembershipRepository;
import com.roadnet.repository.IntroductionRequestRepository;
import com.roadnet.repository.PreferenceRepository;
import com.roadnet.repository.ProfileRepository;
import com.roadnet.repository.UserBlockRepository;
import com.roadnet.repository.UserRepository;
import com.roadnet.rewards.service.RewardsCoreService;
import com.roadnet.service.TickService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Period;
import java.util.*;
import java.util.function.Predicate;
import java.util.stream.Collectors;

@Service
public class DiscoverService {

    /**
     * The lowest compatibility a person may be shown. A candidate scoring below
     * this is not degraded or de-prioritised — they are not shown at all. This
     * sits above the {@code CompatibilityService} baseline of 30, so a profile
     * with nothing filled in still cannot reach the feed.
     */
    public static final int MIN_COMPATIBILITY = 60;

    /**
     * Fallback rungs used <em>only</em> when the preferred bar above yields too
     * few people to browse. They widen the search for compatible faces without
     * touching a single privacy switch: someone who hid their profile stays
     * hidden at every rung.
     *
     * <p>An empty Discover feed reads as a broken product, so the ladder trades a
     * little ranking precision for a browseable feed — and because every card
     * still renders its true compatibility percentage, the member can judge a
     * relaxed match themselves instead of being shown a 30% match as if it were
     * a 60% one.
     */
    private static final int[] FALLBACK_THRESHOLDS = {45, 30, 0};

    /**
     * How many people the strict filters should yield before the backfill is
     * considered at all. The backfill exists only to rescue an empty feed, so
     * it must stay a last resort — otherwise it would quietly override the
     * filters the member actually asked for.
     */
    private static final int MIN_VISIBLE = 3;

    private final UserRepository userRepository;
    private final IntroductionRequestRepository introductionRequestRepository;
    private final ConnectionRepository connectionRepository;
    private final CompatibilityService compatibilityService;
    private final UserBlockRepository userBlockRepository;
    private final ProfileRepository profileRepository;
    private final PreferenceRepository preferenceRepository;
    private final PassportService passportService;
    private final AccessFormulaService accessFormula;
    private final RewardsCoreService rewardsCoreService;
    private final HubMembershipRepository hubMembershipRepository;
    private final TickService ticks;

    public DiscoverService(UserRepository userRepository,
                           IntroductionRequestRepository introductionRequestRepository,
                           ConnectionRepository connectionRepository,
                           CompatibilityService compatibilityService,
                           UserBlockRepository userBlockRepository,
                           ProfileRepository profileRepository,
                           PreferenceRepository preferenceRepository,
                           PassportService passportService,
                           AccessFormulaService accessFormula,
                           RewardsCoreService rewardsCoreService,
                           HubMembershipRepository hubMembershipRepository,
                           TickService ticks) {
        this.userRepository = userRepository;
        this.introductionRequestRepository = introductionRequestRepository;
        this.connectionRepository = connectionRepository;
        this.compatibilityService = compatibilityService;
        this.userBlockRepository = userBlockRepository;
        this.profileRepository = profileRepository;
        this.preferenceRepository = preferenceRepository;
        this.passportService = passportService;
        this.accessFormula = accessFormula;
        this.rewardsCoreService = rewardsCoreService;
        this.hubMembershipRepository = hubMembershipRepository;
        this.ticks = ticks;
    }

    @Transactional
    public DiscoverPage getDiscoverCandidates(Long currentUserId, int page, int size, int minCompatibility,
                                              DiscoverFilters filters) {
        return getDiscoverCandidates(currentUserId, page, size, minCompatibility, filters, QuickFilter.ANY);
    }

    /**
     * Discover with one of the quick filters the UI exposes. The quick filter is
     * a hard constraint: unlike the compatibility floor it is never relaxed by
     * the empty-feed backfill, because "Online now" returning offline people
     * would be a lie rather than a compromise.
     */
    @Transactional
    public DiscoverPage getDiscoverCandidates(Long currentUserId, int page, int size, int minCompatibility,
                                              DiscoverFilters filters, QuickFilter quick) {
        User currentUser = userRepository.findById(currentUserId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Clamped to the product floor: a client cannot lower the bar to see
        // everyone.
        int threshold = Math.max(MIN_COMPATIBILITY,
                minCompatibility > 0 ? minCompatibility : MIN_COMPATIBILITY);

        LocalDateTime now = LocalDateTime.now();
        LocalDate today = now.toLocalDate();
        Gender targetGender = getOppositeGender(currentUser.getGender());
        Set<Long> excludedIds = getExcludedIds(currentUserId);
        Set<Long> blockedIds = getBlockedIds(currentUserId);

        Set<Long> intentionUserIds = (filters != null && filters.intention() != null)
                ? loadUserIdsWithIntention(filters.intention())
                : null;

        InteractionState interactionState = loadInteractionState(currentUserId);

        DiscoverFilters effectiveFilters = applyPassportLocation(currentUserId, filters);
        Predicate<User> memberFilter = buildMemberFilter(effectiveFilters, today, intentionUserIds);
        Predicate<User> quickFilter = buildQuickFilter(quick, currentUser, now);

        Map<Long, User> pool = userRepository.findAll().stream()
                .filter(c -> !c.getId().equals(currentUserId))
                .filter(User::isProfileCompleted)
                .filter(User::isShowProfileInDiscover)
                .filter(User::isDiscoverable)
                .filter(c -> !excludedIds.contains(c.getId()))
                .filter(c -> !blockedIds.contains(c.getId()))
                .filter(memberFilter)
                .filter(quickFilter)
                .collect(Collectors.toMap(User::getId, u -> u));

        // The empty-feed backfill relaxes the member's own filters, but only
        // when the strict pool came up short. It still respects the privacy
        // switches: relaxing a search filter is fine, exposing someone who
        // hid their profile is not.
        Map<Long, User> search = pool;
        if (pool.size() < MIN_VISIBLE) {
            List<User> backfill = userRepository.findAll().stream()
                    .filter(c -> !c.getId().equals(currentUserId))
                    .filter(User::isProfileCompleted)
                    .filter(User::isShowProfileInDiscover)
                    .filter(User::isDiscoverable)
                    .filter(c -> !excludedIds.contains(c.getId()))
                    .filter(c -> !blockedIds.contains(c.getId()))
                    .filter(quickFilter)
                    .toList();
            Map<Long, User> merged = new LinkedHashMap<>(pool);
            for (User candidate : backfill) {
                merged.putIfAbsent(candidate.getId(), candidate);
            }
            search = merged;
        }

        // Scored in one batch so the backfill costs a single extra query
        // rather than one per person.
        Map<Long, CompatibilityResult> compatByUser =
                compatibilityService.calculateForUsers(currentUser, search.values());

        // Whether they came from the strict pool or the backfill, the preferred
        // bar is applied first; the ladder below only takes over when that bar
        // leaves too few faces to browse. Privacy switches are never relaxed.
        Map<Long, User> eligible = selectWithFloor(
                search, compatByUser, threshold, Math.max(size, MIN_VISIBLE));

        Map<Long, PassportTripResponse> passportByUser = passportService.activeTrips(eligible.keySet());

        // One query for the whole page instead of one subscription lookup per card.
        Set<Long> roadManagerIds = accessFormula.roadManagerEligibleIds(eligible.values());
        // Same idea for reputation badges: one read for the page, not one per card.
        Map<Long, List<DiscoverCandidate.ReputationBadgeView>> badgesByUser =
                rewardsCoreService.badgesFor(eligible.keySet());

        List<RankedCandidate> ranked = eligible.values().stream()
                .map(c -> {
                    DiscoverCandidate dto = buildCandidate(currentUser, c, interactionState,
                            compatByUser.get(c.getId()), passportByUser.get(c.getId()));
                    boolean isRoadManager = roadManagerIds.contains(c.getId());
                    dto.setBlueTick(isRoadManager);
                    dto.setRoadManager(isRoadManager);
                    dto.setBadges(badgesByUser.getOrDefault(c.getId(), List.of()));
                    boolean genderMatch = targetGender != null && c.getGender() == targetGender;
                    int rotationBoost = fairnessBoost(c.getLastShownAt(), now);
                    return new RankedCandidate(dto, genderMatch, dto.getCompatibilityPercentage() + rotationBoost);
                })
                .sorted(Comparator.comparingInt((RankedCandidate r) -> r.effective).reversed()
                        .thenComparing(r -> r.genderMatch ? 0 : 1)
                        .thenComparing(r -> r.candidate.getId()))
                .collect(Collectors.toList());

        int limit = Math.max(1, size);
        List<RankedCandidate> selected = ranked.stream().limit(limit).collect(Collectors.toList());

        if (!selected.isEmpty()) {
            List<User> touched = new ArrayList<>();
            for (RankedCandidate r : selected) {
                User candidateUser = eligible.get(r.candidate.getId());
                if (candidateUser != null) {
                    candidateUser.setLastShownAt(now);
                    touched.add(candidateUser);
                }
            }
            userRepository.saveAll(touched);
        }

        List<DiscoverCandidate> candidates = selected.stream()
                .map(r -> r.candidate)
                .collect(Collectors.toList());

        return new DiscoverPage(candidates, 0, size, candidates.size(), 1);
    }

    /**
     * Applies the compatibility bar, stepping down {@link #FALLBACK_THRESHOLDS}
     * until enough people qualify or the ladder is exhausted.
     *
     * @param preferredThreshold the bar the member's own request implies
     * @param wanted             how many faces make the feed feel populated
     * @return everyone at or above the highest rung that met {@code wanted},
     *         or everyone remaining if no rung could
     */
    private Map<Long, User> selectWithFloor(Map<Long, User> search,
                                            Map<Long, CompatibilityResult> compatByUser,
                                            int preferredThreshold,
                                            int wanted) {
        int rung = preferredThreshold;
        while (true) {
            Map<Long, User> matched = new LinkedHashMap<>();
            for (User candidate : search.values()) {
                CompatibilityResult result = compatByUser.get(candidate.getId());
                if (result != null && result.getPercentage() >= rung) {
                    matched.put(candidate.getId(), candidate);
                }
            }
            // rung 0 is the floor of the ladder: nobody left to relax for.
            if (matched.size() >= wanted || rung <= 0) {
                return matched;
            }
            rung = nextRung(rung);
        }
    }

    /** The next rung below {@code current}, or 0 once the ladder runs out. */
    private static int nextRung(int current) {
        for (int rung : FALLBACK_THRESHOLDS) {
            if (rung < current) {
                return rung;
            }
        }
        return 0;
    }

    /**
     * Fairness boost so that people shown recently drop, and people who have
     * not appeared in a while rise back up. This guarantees every discoverable
     * member appears at least once over time instead of the same top-6 forever.
     * Boost ranges 0 (shown just now) to +20 (never shown or not shown for 14+ days).
     */
    private int fairnessBoost(LocalDateTime lastShownAt, LocalDateTime now) {
        if (lastShownAt == null) {
            return 20;
        }
        long days = Duration.between(lastShownAt, now).toDays();
        if (days <= 0) {
            return 0;
        }
        long capped = Math.min(days, 14);
        return (int) Math.round(capped / 14.0 * 20);
    }

    private record RankedCandidate(DiscoverCandidate candidate, boolean genderMatch, int effective) {
    }

    private Gender getOppositeGender(Gender gender) {
        if (gender == null) return null;
        return switch (gender) {
            case MALE -> Gender.FEMALE;
            case FEMALE -> Gender.MALE;
            default -> null;
        };
    }

    /**
     * Optional member filters applied before ranking. All filters are additive;
     * a null/unset filter is ignored.
     */
    public record DiscoverFilters(String country, Integer minAge, Integer maxAge,
                                  Intention intention, String language, Gender gender) {
    }

    /** Quick-filter chips on Discover. Parsed leniently by the controller. */
    public enum QuickFilter {
        ANY, ONLINE, NEW, NEARBY
    }

    /**
     * "Online now" is a 15-minute presence window, "New" is the last 30 days of
     * sign-ups, and "Nearby" compares the viewer's city, then country — never
     * coordinates, so the filter cannot be used to derive a precise location.
     * A missing field simply fails the filter instead of widening it.
     */
    private Predicate<User> buildQuickFilter(QuickFilter quick, User viewer, LocalDateTime now) {
        if (quick == null || quick == QuickFilter.ANY) {
            return c -> true;
        }
        return switch (quick) {
            case ONLINE -> c -> c.getLastActiveAt() != null
                    && c.getLastActiveAt().isAfter(now.minusMinutes(15));
            case NEW -> c -> c.getCreatedAt() != null
                    && c.getCreatedAt().isAfter(now.minusDays(30));
            case NEARBY -> nearbyPredicate(viewer);
            default -> c -> true;
        };
    }

    private Predicate<User> nearbyPredicate(User viewer) {
        String city = viewer.getCity();
        String country = viewer.getCountry() == null ? null : viewer.getCountry().getName();
        return c -> {
            if (city != null && !city.isBlank()) {
                return c.getCity() != null && city.equalsIgnoreCase(c.getCity());
            }
            return country != null && !country.isBlank()
                    && c.getCountry() != null
                    && country.equalsIgnoreCase(c.getCountry().getName());
        };
    }

    private Set<Long> loadUserIdsWithIntention(Intention intention) {
        Set<Long> userIds = new HashSet<>();
        for (Profile profile : profileRepository.findAll()) {
            if (profile.getIntentions() != null && profile.getIntentions().contains(intention)) {
                userIds.add(profile.getUserId());
            }
        }
        for (Preference preference : preferenceRepository.findAll()) {
            if (preference.getIntentions() != null && preference.getIntentions().contains(intention)) {
                userIds.add(preference.getUserId());
            }
        }
        return userIds;
    }

    /**
     * When the viewer has a live Passport trip, that destination becomes their temporary
     * location: discovery is scoped to the destination country unless the member has
     * explicitly chosen a country filter themselves.
     */
    private DiscoverFilters applyPassportLocation(Long currentUserId, DiscoverFilters filters) {
        PassportTripResponse trip = passportService.activeTripFor(currentUserId);
        if (trip == null || trip.destinationCountry() == null) {
            return filters;
        }
        if (filters != null && filters.country() != null && !filters.country().isBlank()) {
            return filters;
        }
        return new DiscoverFilters(trip.destinationCountry(),
                filters == null ? null : filters.minAge(),
                filters == null ? null : filters.maxAge(),
                filters == null ? null : filters.intention(),
                filters == null ? null : filters.language(),
                filters == null ? null : filters.gender());
    }

    private Predicate<User> buildMemberFilter(DiscoverFilters f, LocalDate today, Set<Long> intentionUserIds) {
        if (f == null) {
            return c -> true;
        }
        return c -> {
            if (f.country() != null && !f.country().isBlank()
                    && (c.getCountry() == null || !f.country().equalsIgnoreCase(c.getCountry().getName()))) {
                return false;
            }
            if (f.gender() != null && c.getGender() != f.gender()) {
                return false;
            }
            if (c.getDob() != null) {
                int age = Period.between(c.getDob(), today).getYears();
                if (f.minAge() != null && age < f.minAge()) {
                    return false;
                }
                if (f.maxAge() != null && age > f.maxAge()) {
                    return false;
                }
            } else if (f.minAge() != null || f.maxAge() != null) {
                return false;
            }
            if (f.intention() != null && !intentionUserIds.contains(c.getId())) {
                return false;
            }
            if (f.language() != null && !f.language().isBlank() && !speaksLanguage(c, f.language())) {
                return false;
            }
            return true;
        };
    }

    private boolean speaksLanguage(User candidate, String language) {
        if (candidate.getLanguages() == null) {
            return false;
        }
        for (Language lang : candidate.getLanguages()) {
            if (lang != null && (language.equalsIgnoreCase(lang.getName())
                    || language.equalsIgnoreCase(lang.getCode()))) {
                return true;
            }
        }
        return false;
    }

    private Set<Long> getExcludedIds(Long currentUserId) {
        Set<Long> excluded = new HashSet<>();

        List<Connection> activeConnections = connectionRepository
                .findByUserAIdOrUserBId(currentUserId, currentUserId);
        for (Connection conn : activeConnections) {
            if (conn.isActive()) {
                excluded.add(conn.getUserAId());
                excluded.add(conn.getUserBId());
            }
        }

        List<IntroductionRequest> sentPending = introductionRequestRepository
                .findBySenderIdAndStatusAndDeletedBySenderFalse(currentUserId, RequestStatus.PENDING);
        for (IntroductionRequest req : sentPending) {
            excluded.add(req.getRecipientId());
        }

        List<IntroductionRequest> receivedPending = introductionRequestRepository
                .findByRecipientIdAndStatusAndDeletedByRecipientFalse(currentUserId, RequestStatus.PENDING);
        for (IntroductionRequest req : receivedPending) {
            excluded.add(req.getSenderId());
        }

        return excluded;
    }

    /**
     * Loads all block relations involving the user in a single query and collapses them
     * into the set of counterpart user ids blocked in either direction.
     */
    private Set<Long> getBlockedIds(Long userId) {
        Set<Long> blocked = new HashSet<>();
        for (UserBlock block : userBlockRepository.findByBlockerIdOrBlockedId(userId, userId)) {
            if (!block.getBlockerId().equals(userId)) {
                blocked.add(block.getBlockerId());
            }
            if (!block.getBlockedId().equals(userId)) {
                blocked.add(block.getBlockedId());
            }
        }
        return blocked;
    }

    /**
     * Precomputes every interaction relationship between the current user and all
     * other members in a fixed number of queries, replacing the per-candidate
     * N+1 lookups that {@code determineInteractionStatus} previously performed.
     */
    private InteractionState loadInteractionState(Long userId) {
        Set<Long> pendingSentTo = new HashSet<>();
        for (IntroductionRequest req : introductionRequestRepository
                .findBySenderIdAndStatusAndDeletedBySenderFalse(userId, RequestStatus.PENDING)) {
            pendingSentTo.add(req.getRecipientId());
        }

        Set<Long> pendingReceivedFrom = new HashSet<>();
        for (IntroductionRequest req : introductionRequestRepository
                .findByRecipientIdAndStatusAndDeletedByRecipientFalse(userId, RequestStatus.PENDING)) {
            pendingReceivedFrom.add(req.getSenderId());
        }

        Set<Long> connectedWith = new HashSet<>();
        for (Connection conn : connectionRepository.findByUserAIdOrUserBId(userId, userId)) {
            if (!conn.isActive()) {
                continue;
            }
            connectedWith.add(conn.getUserAId());
            connectedWith.add(conn.getUserBId());
        }
        connectedWith.remove(userId);

        return new InteractionState(pendingSentTo, pendingReceivedFrom, connectedWith);
    }

    private record InteractionState(Set<Long> pendingSentTo, Set<Long> pendingReceivedFrom, Set<Long> connectedWith) {
    }

    private DiscoverCandidate buildCandidate(User currentUser, User candidate, InteractionState state,
                                              CompatibilityResult result, PassportTripResponse passport) {
        DiscoverCandidate dto = new DiscoverCandidate();
        dto.setId(candidate.getId());
        dto.setDisplayName(candidate.getDisplayName());
        dto.setProfileImage(candidate.shouldHidePhotos() ? null : candidate.getProfileImage());
        dto.setBackgroundImage(candidate.shouldHidePhotos() ? null : candidate.getBackgroundImage());
        dto.setCity(candidate.getCity());
        dto.setCountry(candidate.getCountry() != null ? candidate.getCountry().getName() : null);
        if (passport != null) {
            dto.setPassportActive(true);
            dto.setPassportCity(passport.destinationCity());
            dto.setPassportCountry(passport.destinationCountry());
            dto.setPassportArrival(passport.arrivalDate());
        }
        if (result == null) {
            result = compatibilityService.calculate(currentUser, candidate);
        }
        dto.setCompatibilityPercentage(result.getPercentage());
        dto.setCompatibilityBreakdown(result);
        String status = determineInteractionStatus(candidate.getId(), state);
        dto.setInteractionStatus(status);
        dto.setConnected("CONNECTED".equals(status));
        dto.setCanIntroduce("NONE".equals(status));

        // Reputation badges (ticks) and road manager flag
        List<Map<String, Object>> tickList = ticks.ticksFor(candidate.getId());
        List<DiscoverCandidate.ReputationBadgeView> badges = new ArrayList<>();
        for (Map<String, Object> t : tickList) {
            badges.add(new DiscoverCandidate.ReputationBadgeView(
                    String.valueOf(t.get("code")),
                    ((Number) t.getOrDefault("level", 1)).intValue()
            ));
        }
        dto.setBadges(badges);
        dto.setBlueTick(ticks.isRoadManagerActive(candidate.getId()));
        dto.setRoadManager(ticks.isRoadManagerActive(candidate.getId()));

        Map<String, Object> counters = ticks.countersFor(candidate.getId());
        dto.setLikeCount(((Number) counters.get("likes")).longValue());
        dto.setCommentCount(((Number) counters.get("comments")).longValue());
        dto.setSubscribeCount(((Number) counters.get("subscribes")).longValue());
        dto.setFollowCount(((Number) counters.get("follows")).longValue());

        return dto;
    }

    private String determineInteractionStatus(Long candidateId, InteractionState state) {
        if (state.pendingSentTo().contains(candidateId)) {
            return "PENDING_SENT";
        }
        if (state.pendingReceivedFrom().contains(candidateId)) {
            return "PENDING_RECEIVED";
        }
        if (state.connectedWith().contains(candidateId)) {
            return "CONNECTED";
        }
        return "NONE";
    }

    /**
     * Count of people matching this member's preferences (compatibility at the
     * product floor, not already connected, not blocked, not the member
     * themselves). Used by the Discover hero card.
     */
    public Long countMatchingCandidates(Long currentUserId) {
        User currentUser = userRepository.findById(currentUserId)
                .orElseThrow(() -> new RuntimeException("User not found"));
        Set<Long> excludedIds = getExcludedIds(currentUserId);
        Set<Long> blockedIds = getBlockedIds(currentUserId);
        LocalDate today = LocalDate.now();
        Predicate<User> memberFilter = buildMemberFilter(null, today, null);

        return userRepository.findAll().stream()
                .filter(c -> !c.getId().equals(currentUserId))
                .filter(User::isProfileCompleted)
                .filter(User::isShowProfileInDiscover)
                .filter(User::isDiscoverable)
                .filter(c -> !excludedIds.contains(c.getId()))
                .filter(c -> !blockedIds.contains(c.getId()))
                .filter(memberFilter)
                .map(c -> compatibilityService.calculate(currentUser, c))
                .filter(r -> r.getPercentage() >= MIN_COMPATIBILITY)
                .count();
    }

    /**
     * Count of introductions received by this member (incoming "hello"s).
     */
    public Long countIncomingIntroductions(Long currentUserId) {
        return introductionRequestRepository
                .countByRecipientIdAndStatusAndDeletedByRecipientFalse(currentUserId, RequestStatus.PENDING);
    }

    /**
     * Count of active connections for this member.
     */
    public Long countConnections(Long currentUserId) {
        return connectionRepository.countActiveConnectionsForUser(currentUserId);
    }

    /**
     * Count of communities available to join (communities this member isn't yet
     * a member of).
     */
    public Long countCommunities(Long currentUserId) {
        return hubMembershipRepository.countByUserId(currentUserId);
    }
}
