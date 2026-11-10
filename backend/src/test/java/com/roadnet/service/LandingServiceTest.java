package com.roadnet.service;

import com.roadnet.model.Country;
import com.roadnet.model.Moment;
import com.roadnet.model.MomentReaction;
import com.roadnet.model.User;
import com.roadnet.model.enums.ReportStatus;
import com.roadnet.model.enums.Role;
import com.roadnet.model.enums.UserStatus;
import com.roadnet.repository.ConnectionRepository;
import com.roadnet.repository.MomentCommentRepository;
import com.roadnet.repository.MomentReactionRepository;
import com.roadnet.repository.MomentRepository;
import com.roadnet.repository.ReportRepository;
import com.roadnet.repository.UserRepository;
import com.roadnet.rewards.model.RoadEvent;
import com.roadnet.rewards.repository.RoadEventRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class LandingServiceTest {

    private final UserRepository userRepository = mock(UserRepository.class);
    private final ConnectionRepository connectionRepository = mock(ConnectionRepository.class);
    private final MomentRepository momentRepository = mock(MomentRepository.class);
    private final MomentReactionRepository momentReactionRepository = mock(MomentReactionRepository.class);
    private final MomentCommentRepository momentCommentRepository = mock(MomentCommentRepository.class);
    private final RoadEventRepository roadEventRepository = mock(RoadEventRepository.class);
    private final ReportRepository reportRepository = mock(ReportRepository.class);

    private LandingService service() {
        return new LandingService(userRepository, connectionRepository, momentRepository,
                momentReactionRepository, momentCommentRepository, roadEventRepository,
                reportRepository);
    }

private static User user(long id, String name, String username, String city, String country,
                              boolean verified) {
        User user = new User();
        user.setId(id);
        user.setDisplayName(name);
        user.setUsername(username);
        user.setCity(city);
        user.setVerified(verified);
        user.setStatus(UserStatus.ACTIVE);
        if (country != null) {
            Country c = new Country();
            c.setName(country);
            user.setCountry(c);
        }
        return user;
    }

    private static Moment moment(long id, long authorId, String content, LocalDateTime at) {
        Moment moment = new Moment();
        moment.setId(id);
        moment.setAuthorId(authorId);
        moment.setContent(content);
        moment.setCreatedAt(at);
        return moment;
    }

    @Test
    void snapshotCountsActiveMembersAndProjectsRealMoments() {
        User diane = user(1, "Diane", "diane", "Kigali", "Rwanda", true);
        User kofi = user(2, "Kofi", "kofi", "Kigali", "Ghana", false);
        User amina = user(3, "Amina", "amina", "Nairobi", "Kenya", true);
        User banned = user(4, "Spam", "spam", "Lagos", "Nigeria", true);
        banned.setStatus(UserStatus.BANNED);

        when(userRepository.findByRole(Role.USER)).thenReturn(List.of(diane, kofi, amina, banned));

        Moment latest = moment(10, 1, "Sunset over Kigali", LocalDateTime.of(2026, 3, 2, 9, 0));
        Moment other = moment(11, 3, "Market day", LocalDateTime.of(2026, 3, 1, 9, 0));
        Moment byBanned = moment(12, 4, "Buy followers", LocalDateTime.of(2026, 3, 3, 9, 0));
        when(momentRepository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of(byBanned, latest, other));
        when(momentRepository.count()).thenReturn(3L);

        when(momentReactionRepository.findByMomentId(10L)).thenReturn(List.of(
                reaction("❤️"), reaction("❤️"), reaction("🔥")));
        when(momentReactionRepository.countByMomentId(10L)).thenReturn(3L);
        when(momentCommentRepository.countByMomentId(10L)).thenReturn(2L);

        when(connectionRepository.countByActiveTrue()).thenReturn(7L);
        when(roadEventRepository.countByActiveTrue()).thenReturn(6L);

        Map<String, Object> snapshot = service().snapshot();

        @SuppressWarnings("unchecked")
        Map<String, Object> stats = (Map<String, Object>) snapshot.get("stats");
        assertThat(stats.get("members")).isEqualTo(3L);
        assertThat(stats.get("verifiedMembers")).isEqualTo(2L);
        assertThat(stats.get("countries")).isEqualTo(3L);
        assertThat(stats.get("cities")).isEqualTo(2L);
        assertThat(stats.get("connections")).isEqualTo(7L);
        assertThat(stats.get("moments")).isEqualTo(3L);
        assertThat(stats.get("events")).isEqualTo(6L);

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> moments = (List<Map<String, Object>>) snapshot.get("moments");
        assertThat(moments).hasSize(2);
        assertThat(moments).extracting(m -> m.get("authorName")).containsExactly("Diane", "Amina");
        assertThat(moments.get(0).get("city")).isEqualTo("Kigali");
        assertThat(moments.get(0).get("country")).isEqualTo("Rwanda");
        assertThat(moments.get(0).get("commentCount")).isEqualTo(2L);
        assertThat(moments.get(0).get("reactionCount")).isEqualTo(3L);

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> reactions = (List<Map<String, Object>>) moments.get(0).get("reactions");
        assertThat(reactions).hasSize(2);
        assertThat(reactions.get(0).get("emoji")).isEqualTo("❤️");
        assertThat(reactions.get(0).get("count")).isEqualTo(2L);
    }

    @Test
    void snapshotPublishesBusiestCityHubsWithRealMemberCounts() {
        when(userRepository.findByRole(Role.USER)).thenReturn(List.of(
                user(1L, "Diane", "diane", "Kigali", "Rwanda", true),
                user(2L, "Amina", "amina", "Kigali", "Rwanda", true),
                user(3L, "Brian", "brian", "Nairobi", "Kenya", false)));
        when(momentRepository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of());

        Map<String, Object> snapshot = service().snapshot();

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> hubs = (List<Map<String, Object>>) snapshot.get("hubs");
        assertThat(hubs).extracting(h -> h.get("name")).containsExactly("Kigali", "Nairobi");
        assertThat(hubs.get(0).get("people")).isEqualTo(2L);
        assertThat(hubs.get(1).get("people")).isEqualTo(1L);
    }

    @Test
    void snapshotPublishesAtMostThreeHubsAndSkipsMembersWithoutACity() {
        when(userRepository.findByRole(Role.USER)).thenReturn(List.of(
                user(1L, "A", "a", "Kigali", "Rwanda", true),
                user(2L, "B", "b", "Kigali", "Rwanda", true),
                user(3L, "C", "c", "Nairobi", "Kenya", true),
                user(4L, "D", "d", "Accra", "Ghana", true),
                user(5L, "E", "e", "Dakar", "Senegal", true),
                // No city recorded - must never produce a blank hub card.
                user(6L, "F", "f", null, "Rwanda", true)));
        when(momentRepository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of());

        Map<String, Object> snapshot = service().snapshot();

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> hubs = (List<Map<String, Object>>) snapshot.get("hubs");
        assertThat(hubs).hasSize(3);
        assertThat(hubs).extracting(h -> h.get("name")).containsExactly("Kigali", "Accra", "Dakar");
        // A member with no city must never surface as a blank hub card.
        assertThat(hubs).allSatisfy(hub -> assertThat((String) hub.get("name")).isNotBlank());
    }

    @Test
    void snapshotPublishesNoHubsWhenNobodyHasACity() {
        when(userRepository.findByRole(Role.USER)).thenReturn(List.of());
        when(momentRepository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of());

        Map<String, Object> snapshot = service().snapshot();

        assertThat(snapshot.get("hubs")).isEqualTo(List.of());
    }

    @Test
    void snapshotIsSafeWhenThereIsNoDataYet() {
        when(userRepository.findByRole(Role.USER)).thenReturn(List.of());
        when(momentRepository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of());

        Map<String, Object> snapshot = service().snapshot();

        @SuppressWarnings("unchecked")
        Map<String, Object> stats = (Map<String, Object>) snapshot.get("stats");
        assertThat(stats.get("members")).isEqualTo(0L);
        assertThat(stats.get("countries")).isEqualTo(0L);
        assertThat(snapshot.get("moments")).isEqualTo(List.of());
    }

    private static MomentReaction reaction(String emoji) {
        MomentReaction reaction = new MomentReaction();
        reaction.setEmoji(emoji);
        return reaction;
    }

    @Test
    void snapshotPublishesSafetyTransparency() {
        when(userRepository.findByRole(Role.USER)).thenReturn(List.of());
        when(momentRepository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of());
        when(reportRepository.countByStatus(ReportStatus.RESOLVED)).thenReturn(42L);
        when(reportRepository.countByStatusAndResolvedAtAfter(eq(ReportStatus.RESOLVED), any(LocalDateTime.class)))
                .thenReturn(6L);
        when(reportRepository.countByStatusNot(ReportStatus.RESOLVED)).thenReturn(3L);

        @SuppressWarnings("unchecked")
        Map<String, Object> safety = (Map<String, Object>) service().snapshot().get("safety");

        assertThat(safety.get("reportsHandled")).isEqualTo(42L);
        assertThat(safety.get("resolvedLast7Days")).isEqualTo(6L);
        assertThat(safety.get("openNow")).isEqualTo(3L);
    }

    @Test
    void resolvedLast7DaysIsKeyedOnResolutionTimeNotFilingTime() {
        when(reportRepository.countByStatus(ReportStatus.RESOLVED)).thenReturn(1L);
        when(reportRepository.countByStatusNot(ReportStatus.RESOLVED)).thenReturn(0L);

        ArgumentCaptor<LocalDateTime> window = ArgumentCaptor.forClass(LocalDateTime.class);
        service().safetyTransparency();

        verify(reportRepository).countByStatusAndResolvedAtAfter(eq(ReportStatus.RESOLVED), window.capture());

        // Roughly 7 days back, not zero: counting by createdAt would report
        // reports filed this week rather than reports resolved this week.
        assertThat(window.getValue())
                .isBetween(LocalDateTime.now().minusDays(7).minusMinutes(1),
                        LocalDateTime.now().minusDays(7).plusMinutes(1));
    }

    @Test
    void safetyTransparencyIsZeroedRatherThanNullWhenThereIsNoActivity() {
        Map<String, Object> safety = service().safetyTransparency();

        assertThat(safety.get("reportsHandled")).isEqualTo(0L);
        assertThat(safety.get("resolvedLast7Days")).isEqualTo(0L);
        assertThat(safety.get("openNow")).isEqualTo(0L);
    }

    @Test
    void hubCardsCarryRealRecentActivity() {
        User diane = user(1L, "Diane", "diane", "Kigali", "Rwanda", true);
        diane.setCreatedAt(LocalDateTime.now().minusDays(1));
        User kofi = user(2L, "Kofi", "kofi", "Kigali", "Ghana", true);
        kofi.setCreatedAt(LocalDateTime.now().minusDays(40));
        when(userRepository.findByRole(Role.USER)).thenReturn(List.of(diane, kofi));

        RoadEvent event = new RoadEvent();
        event.setTitle("Kigali Design Week");
        event.setCity("kigali");
        event.setVenue("Kigali Arena");
        event.setStartsAt(LocalDateTime.now().plusDays(3));
        when(roadEventRepository.findByActiveTrueOrderByStartsAtAsc()).thenReturn(List.of(event));

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> hubs = (List<Map<String, Object>>) service().snapshot().get("hubs");

        assertThat(hubs).hasSize(1);
        Map<String, Object> hub = hubs.get(0);
        assertThat(hub.get("name")).isEqualTo("Kigali");
        assertThat(hub.get("people")).isEqualTo(2L);
        // Only Diane joined inside the window; Kofi did not.
        assertThat(hub.get("newThisWeek")).isEqualTo(1L);
        assertThat((List<String>) hub.get("newestMembers")).containsExactly("Diane", "Kofi");

        @SuppressWarnings("unchecked")
        Map<String, Object> nextEvent = (Map<String, Object>) hub.get("nextEvent");
        assertThat(nextEvent).isNotNull();
        assertThat(nextEvent.get("title")).isEqualTo("Kigali Design Week");
        assertThat(nextEvent.get("venue")).isEqualTo("Kigali Arena");
    }

    @Test
    void hubCardsReportZeroActivityRatherThanFillingPlaceholders() {
        User kofi = user(2L, "Kofi", "kofi", "Kigali", "Ghana", true);
        kofi.setCreatedAt(LocalDateTime.now().minusDays(400));
        when(userRepository.findByRole(Role.USER)).thenReturn(List.of(kofi));
        when(momentRepository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of());
        when(roadEventRepository.findByActiveTrueOrderByStartsAtAsc()).thenReturn(List.of());

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> hubs = (List<Map<String, Object>>) service().snapshot().get("hubs");

        assertThat(hubs).hasSize(1);
        assertThat(hubs.get(0).get("newThisWeek")).isEqualTo(0L);
        assertThat(hubs.get(0).get("momentsShared")).isEqualTo(0L);
        assertThat(hubs.get(0).get("nextEvent")).isNull();
    }

    @Test
    void hubCardsNeverIncludePastEventsOrOtherCitiesMoments() {
        User diane = user(1L, "Diane", "diane", "Kigali", "Rwanda", true);
        diane.setCreatedAt(LocalDateTime.now().minusDays(2));
        when(userRepository.findByRole(Role.USER)).thenReturn(List.of(diane));

        RoadEvent past = new RoadEvent();
        past.setTitle("Already Finished");
        past.setCity("Kigali");
        past.setStartsAt(LocalDateTime.now().minusDays(5));
        when(roadEventRepository.findByActiveTrueOrderByStartsAtAsc()).thenReturn(List.of(past));

        // A moment authored by someone outside this city must not be counted.
        Moment foreign = moment(99L, 4242L, "From another city", LocalDateTime.now().minusDays(1));
        when(momentRepository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of(foreign));

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> hubs = (List<Map<String, Object>>) service().snapshot().get("hubs");

        assertThat(hubs.get(0).get("momentsShared")).isEqualTo(0L);
        assertThat(hubs.get(0).get("nextEvent")).isNull();
    }
}
