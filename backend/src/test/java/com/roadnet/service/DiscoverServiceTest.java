package com.roadnet.service;

import com.roadnet.dto.CompatibilityResult;
import com.roadnet.dto.DiscoverCandidate;
import com.roadnet.dto.DiscoverPage;
import com.roadnet.model.Connection;
import com.roadnet.model.Country;
import com.roadnet.model.Language;
import com.roadnet.model.Profile;
import com.roadnet.model.User;
import com.roadnet.model.enums.Gender;
import com.roadnet.model.enums.Intention;
import com.roadnet.repository.ConnectionRepository;
import com.roadnet.repository.HubMembershipRepository;
import com.roadnet.repository.IntroductionRequestRepository;
import com.roadnet.repository.PreferenceRepository;
import com.roadnet.repository.ProfileRepository;
import com.roadnet.repository.UserBlockRepository;
import com.roadnet.repository.UserRepository;
import com.roadnet.rewards.service.RewardsCoreService;
import com.roadnet.service.DiscoverService.DiscoverFilters;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class DiscoverServiceTest {

    private static final int MIN_VISIBLE = 3;

    private UserRepository userRepository;
    private IntroductionRequestRepository introductionRequestRepository;
    private ConnectionRepository connectionRepository;
    private UserBlockRepository userBlockRepository;
    private ProfileRepository profileRepository;
    private PreferenceRepository preferenceRepository;
    private CompatibilityService compatibilityService;
    private PassportService passportService;
    private AccessFormulaService accessFormula;
    private RewardsCoreService rewardsCoreService;
    private HubMembershipRepository hubMembershipRepository;
    private TickService tickService;
    private DiscoverService service;

    private final Country senegal = new Country("Senegal", "SN", "");
    private final Country nigeria = new Country("Nigeria", "NG", "");
    private final Country italy = new Country("Italy", "IT", "");

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        introductionRequestRepository = mock(IntroductionRequestRepository.class);
        connectionRepository = mock(ConnectionRepository.class);
        userBlockRepository = mock(UserBlockRepository.class);
        profileRepository = mock(ProfileRepository.class);
        preferenceRepository = mock(PreferenceRepository.class);
        compatibilityService = mock(CompatibilityService.class);
        passportService = mock(PassportService.class);
        accessFormula = mock(AccessFormulaService.class);
        when(accessFormula.roadManagerEligibleIds(any())).thenReturn(java.util.Set.of());

        rewardsCoreService = mock(RewardsCoreService.class);
        // No member has earned a badge yet unless a test opts in.
        when(rewardsCoreService.badgesFor(any())).thenReturn(java.util.Map.of());

        hubMembershipRepository = mock(HubMembershipRepository.class);
        tickService = mock(TickService.class);
        when(hubMembershipRepository.countByUserId(any())).thenReturn(0L);
        when(tickService.ticksFor(any())).thenReturn(List.of());
        when(tickService.isRoadManagerActive(any())).thenReturn(false);
        when(tickService.countersFor(any())).thenReturn(Map.of(
                "likes", 0L, "comments", 0L, "subscribes", 0L, "follows", 0L));

        service = new DiscoverService(userRepository, introductionRequestRepository,
                connectionRepository, compatibilityService, userBlockRepository,
                profileRepository, preferenceRepository, passportService,
                accessFormula, rewardsCoreService, hubMembershipRepository, tickService);
        when(passportService.activeTrips(any())).thenReturn(Map.of());

        when(compatibilityService.calculateForUsers(any(), any()))
                .thenAnswer(inv -> {
                    Map<Long, CompatibilityResult> map = new java.util.HashMap<>();
                    for (User u : (Iterable<User>) inv.getArgument(1)) {
                        map.put(u.getId(), new CompatibilityResult(90, Map.of()));
                    }
                    return map;
                });
        when(userRepository.saveAll(any())).thenReturn(new ArrayList<>());
        when(userBlockRepository.findByBlockerIdOrBlockedId(any(), any())).thenReturn(List.of());
        when(introductionRequestRepository.findBySenderIdAndStatusAndDeletedBySenderFalse(any(), any()))
                .thenReturn(List.of());
        when(introductionRequestRepository.findByRecipientIdAndStatusAndDeletedByRecipientFalse(any(), any()))
                .thenReturn(List.of());
        when(connectionRepository.findByUserAIdOrUserBId(any(), any())).thenReturn(List.of());
        when(profileRepository.findAll()).thenReturn(List.of());
        when(preferenceRepository.findAll()).thenReturn(List.of());
    }

    private void stubPool(List<User> members) {
        when(userRepository.findAll()).thenReturn(members);
    }

    private DiscoverPage fetch(Long viewerId, DiscoverFilters filters) {
        when(userRepository.findById(viewerId))
                .thenReturn(Optional.ofNullable(members.stream().filter(m -> m.getId().equals(viewerId))
                        .findFirst().orElse(null)));
        return service.getDiscoverCandidates(viewerId, 0, 6, 0, filters);
    }

    @Test
    void returnsRankedCandidatesByCompatibility() {
        matchingPool(4);

        DiscoverPage page = fetch(1L, null);

        assertThat(page.getCandidates()).hasSize(4);
        assertThat(page.getCandidates()).allSatisfy(c -> {
            assertThat(c.getInteractionStatus()).isEqualTo("NONE");
            assertThat(c.isCanIntroduce()).isTrue();
        });
    }

    @Test
    void connectedMembersAreHiddenFromDiscover() {
        matchingPool(2);

        Connection conn = new Connection(1L, 2L);
        conn.setActive(true);
        when(connectionRepository.findByUserAIdOrUserBId(1L, 1L)).thenReturn(List.of(conn));

        DiscoverPage page = fetch(1L, null);

        assertThat(page.getCandidates().stream().map(DiscoverCandidate::getId))
                .doesNotContain(2L);
    }

    @Test
    void countryFilterKeepsOnlyMatchingMembers() {
        List<User> members = matchingPool(4);
        members.get(4).setCountry(nigeria);
        stubPool(members);

        DiscoverPage page = fetch(1L, new DiscoverFilters("Senegal", null, null, null, null, null));

        assertThat(page.getCandidates()).hasSize(MIN_VISIBLE);
        assertThat(page.getCandidates())
                .allSatisfy(c -> assertThat(c.getCountry()).isEqualTo("Senegal"));
    }

    @Test
    void ageFilterIncludesOnlyMembersInsideTheRange() {
        List<User> members = matchingPool(4);
        members.get(4).setDob(LocalDate.of(1980, 1, 1));
        stubPool(members);

        DiscoverPage page = fetch(1L, new DiscoverFilters(null, 25, 40, null, null, null));

        assertThat(page.getCandidates()).hasSize(MIN_VISIBLE);
        assertThat(page.getCandidates())
                .allSatisfy(c -> assertThat(memberById(c.getId()).getDob().getYear()).isBetween(1985, 2000));
    }

    @Test
    void intentionFilterKeepsOnlyMembersListingThatIntention() {
        List<User> members = matchingPool(4);
        Profile otherProfile = new Profile();
        otherProfile.setUserId(4L);
        otherProfile.setIntentions(List.of(Intention.FRIENDSHIP));
        List<Profile> all = new ArrayList<>();
        for (long id = 2; id <= 5; id++) {
            Profile p = new Profile();
            p.setUserId(id);
            p.setIntentions(id == 4L
                    ? List.of(Intention.FRIENDSHIP)
                    : List.of(Intention.MARRIAGE, Intention.SERIOUS_RELATIONSHIP));
            all.add(p);
        }
        when(profileRepository.findAll()).thenReturn(all);
        when(preferenceRepository.findAll()).thenReturn(List.of());
        stubPool(members);

        DiscoverPage page = fetch(1L,
                new DiscoverFilters(null, null, null, Intention.MARRIAGE, null, null));

        assertThat(page.getCandidates()).hasSize(MIN_VISIBLE);
        assertThat(page.getCandidates().stream().map(DiscoverCandidate::getId))
                .doesNotContain(4L);
    }

    @Test
    void languageFilterMatchesCandidateSpokenLanguages() {
        List<User> members = matchingPool(4);
        User other = members.get(4);
        other.setLanguages(List.of(new Language("English", "en")));
        stubPool(members);

        DiscoverPage page = fetch(1L,
                new DiscoverFilters(null, null, null, null, "French", null));

        assertThat(page.getCandidates()).hasSize(MIN_VISIBLE);
        assertThat(page.getCandidates().stream().map(DiscoverCandidate::getId))
                .doesNotContain(other.getId());
    }

    @Test
    void genderFilterNarrowsTheCandidatePool() {
        List<User> members = matchingPool(4);
        members.get(4).setGender(Gender.NON_BINARY);
        stubPool(members);

        DiscoverPage page = fetch(1L,
                new DiscoverFilters(null, null, null, null, null, Gender.MALE));

        assertThat(page.getCandidates()).hasSize(MIN_VISIBLE);
        assertThat(page.getCandidates().stream().map(DiscoverCandidate::getId))
                .doesNotContain(5L);
    }

    @Test
    void keepsMinimumVisibleCandidatesEvenWhenFiltersMatchNothing() {
        List<User> members = matchingPool(3);
        stubPool(members);

        DiscoverPage page = fetch(1L, new DiscoverFilters("Neverland", null, null, null, null, null));

        assertThat(page.getCandidates()).hasSize(3);
    }

    @Test
    void interactionLookupsAreBatchQueriesNotPerCandidateNPlusOne() {
        List<User> members = matchingPool(4);
        stubPool(members);

        fetch(1L, null);

        verify(connectionRepository, never()).existsByUserAIdAndUserBId(any(), any());
        verify(introductionRequestRepository, never())
                .findBySenderIdAndRecipientIdAndStatusAndDeletedBySenderFalse(any(), any(), any());
    }

    @Test
    void cardsCarryRoadManagerFlagAndObservedReputationBadges() {
        matchingPool(3);
        // Member 2 is an eligible Road Manager; member 3 has earned two badges.
        when(accessFormula.roadManagerEligibleIds(any())).thenReturn(java.util.Set.of(2L));
        when(rewardsCoreService.badgesFor(any())).thenReturn(java.util.Map.of(
                3L, List.of(
                        new DiscoverCandidate.ReputationBadgeView("GENTLEMAN", 2),
                        new DiscoverCandidate.ReputationBadgeView("WEALTH", 1))));

        DiscoverPage page = fetch(1L, null);
        Map<Long, DiscoverCandidate> byId = page.getCandidates().stream()
                .collect(Collectors.toMap(DiscoverCandidate::getId, c -> c));

        DiscoverCandidate roadManager = byId.get(2L);
        assertThat(roadManager.isRoadManager()).isTrue();
        assertThat(roadManager.isBlueTick()).isTrue();

        DiscoverCandidate badgeHolder = byId.get(3L);
        assertThat(badgeHolder.isRoadManager()).isFalse();
        assertThat(badgeHolder.getBadges())
                .extracting(DiscoverCandidate.ReputationBadgeView::type)
                .containsExactly("GENTLEMAN", "WEALTH");

        // No badge data means no badges, not a null field the card must guard.
        assertThat(byId.get(2L).getBadges()).isEmpty();
    }

    @Test
    void badgesAreReadOnceForTheWholePageNotPerCandidate() {
        matchingPool(4);

        fetch(1L, null);

        verify(rewardsCoreService, org.mockito.Mockito.times(1)).badgesFor(any());
    }

    /* --------------------------- helpers ---------------------------- */

    private List<User> members = new ArrayList<>();

    private List<User> matchingPool(int extraMembers) {
        List<User> out = new ArrayList<>();
        out.add(user(1L, "viewer@example.com", Gender.FEMALE, LocalDate.of(1994, 1, 1), "Italy"));
        for (long id = 2; id <= 1 + extraMembers; id++) {
            User u = user(id, "member" + id + "@example.com", Gender.MALE,
                    LocalDate.of(1992, 1, 1), "Dakar");
            u.setCountry(senegal);
            u.setLanguages(List.of(new Language("French", "fr")));
            Profile profile = new Profile();
            profile.setUserId(id);
            profile.setIntentions(List.of(Intention.MARRIAGE, Intention.SERIOUS_RELATIONSHIP));
            out.add(u);
        }
        members = out;
        stubPool(members);
        when(profileRepository.findAll()).thenReturn(
                out.stream().filter(u -> !u.getId().equals(1L))
                        .map(u -> {
                            Profile p = new Profile();
                            p.setUserId(u.getId());
                            p.setIntentions(List.of(Intention.MARRIAGE, Intention.SERIOUS_RELATIONSHIP));
                            return p;
                        }).collect(Collectors.toList()));
        return out;
    }

    private User memberById(Long id) {
        return members.stream().filter(m -> m.getId().equals(id)).findFirst().orElseThrow();
    }

    private User user(long id, String email, Gender gender, LocalDate dob, String city) {
        User u = new User();
        u.setId(id);
        u.setUsername(email.split("@")[0]);
        u.setEmail(email);
        u.setPasswordHash("x");
        u.setDisplayName("User " + id);
        u.setDob(dob);
        u.setGender(gender);
        u.setCity(city);
        u.setCountry(italy);
        u.setProfileCompleted(true);
        u.setDiscoverable(true);
        u.setShowProfileInDiscover(true);
        u.setLastShownAt(LocalDateTime.now().minusDays(5));
        return u;
    }
}
