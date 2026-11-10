package com.roadnet.service;

import com.roadnet.dto.PassportTripRequest;
import com.roadnet.dto.PassportTripResponse;
import com.roadnet.exception.ApiException;
import com.roadnet.model.Connection;
import com.roadnet.model.Country;
import com.roadnet.model.PassportTrip;
import com.roadnet.model.User;
import com.roadnet.model.UserSubscription;
import com.roadnet.model.enums.NotificationType;
import com.roadnet.model.enums.SubscriptionTier;
import com.roadnet.model.enums.UserSubscriptionStatus;
import com.roadnet.repository.ConnectionRepository;
import com.roadnet.repository.CountryRepository;
import com.roadnet.repository.PassportTripRepository;
import com.roadnet.repository.UserRepository;
import com.roadnet.repository.UserSubscriptionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class PassportServiceTest {

    private final PassportTripRepository tripRepository = mock(PassportTripRepository.class);
    private final CountryRepository countryRepository = mock(CountryRepository.class);
    private final ConnectionRepository connectionRepository = mock(ConnectionRepository.class);
    private final NotificationService notificationService = mock(NotificationService.class);
    private final UserRepository userRepository = mock(UserRepository.class);
    private final UserSubscriptionRepository userSubscriptionRepository = mock(UserSubscriptionRepository.class);

    private final AccessFormulaService accessFormula = new AccessFormulaService(userRepository, userSubscriptionRepository, new SubscriptionServiceCatalog());

    private final Country kenya = new Country("Kenya", "KE", "🇰🇪");

    @BeforeEach
    void setUp() {
        kenya.setId(9L);
        when(connectionRepository.findActiveByUserOrderByCreatedAtDesc(any())).thenReturn(List.of());
        // Default: no active subscriptions (deny premium events)
        when(userSubscriptionRepository.findByUserIdOrderByStartedAtDesc(any())).thenReturn(List.of());
    }

    private PassportService service() {
        return new PassportService(tripRepository, countryRepository, accessFormula,
                connectionRepository, notificationService);
    }

    private Connection connection(Long userA, Long userB) {
        Connection c = new Connection();
        c.setUserAId(userA);
        c.setUserBId(userB);
        c.setActive(true);
        return c;
    }

    private User user(long id, SubscriptionTier tier) {
        User u = new User();
        u.setId(id);
        u.setSubscriptionTier(tier);
        when(userRepository.findById(id)).thenReturn(Optional.of(u));
        return u;
    }

    private void allowPremiumEventsForUser(long userId) {
        UserSubscription sub = new UserSubscription();
        sub.setUserId(userId);
        sub.setStatus(UserSubscriptionStatus.ACTIVE);
        sub.setSource("IN_PERSON");
        when(userSubscriptionRepository.findByUserIdOrderByStartedAtDesc(userId))
                .thenReturn(List.of(sub));
    }

    private void denyPremiumEventsForUser(long userId) {
        when(userSubscriptionRepository.findByUserIdOrderByStartedAtDesc(userId))
                .thenReturn(List.of());
    }

    private void allowTripPersistence() {
        when(countryRepository.findById(9L)).thenReturn(Optional.of(kenya));
        when(tripRepository.save(any(PassportTrip.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    @Test
    void freeMembersCannotUsePassport() {
        denyPremiumEventsForUser(1L);
        user(1L, SubscriptionTier.FREE);

        assertThatThrownBy(() -> service().setTrip(1L,
                new PassportTripRequest(9L, "Nairobi", LocalDate.now().plusDays(10), null, "Hi")))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("Passport");
    }

    @Test
    void plusMembersCannotUsePassport() {
        denyPremiumEventsForUser(1L);
        user(1L, SubscriptionTier.PLUS);

        assertThatThrownBy(() -> service().setTrip(1L,
                new PassportTripRequest(9L, "Nairobi", LocalDate.now().plusDays(10), null, "Hi")))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("Passport");
    }

    @Test
    void premiumMembersKeepPassport() {
        denyPremiumEventsForUser(1L);
        user(1L, SubscriptionTier.PREMIUM);

        assertThat(service().status(1L).get("available")).isEqualTo(true);
    }

    @Test
    void goldMemberCanSetTripAndItPersistsDestination() {
        allowPremiumEventsForUser(2L);
        user(2L, SubscriptionTier.GOLD);
        allowTripPersistence();
        when(tripRepository.findByUserId(2L)).thenReturn(Optional.empty());

        PassportTripResponse response = service().setTrip(2L,
                new PassportTripRequest(9L, "Nairobi", LocalDate.now().plusDays(5),
                        LocalDate.now().plusDays(14), "Visiting family"));

        assertThat(response.destinationCountry()).isEqualTo("Kenya");
        assertThat(response.destinationCity()).isEqualTo("Nairobi");
        assertThat(response.upcoming()).isTrue();
        assertThat(response.currentlyTraveling()).isFalse();
        assertThat(response.daysUntilArrival()).isEqualTo(5);
        assertThat(response.note()).isEqualTo("Visiting family");
    }

    @Test
    void tripUpdateNotifiesEveryConnectionWithAProfileDeepLink() {
        allowPremiumEventsForUser(2L);
        User actor = user(2L, SubscriptionTier.GOLD);
        actor.setDisplayName("Aline");
        allowTripPersistence();
        when(tripRepository.findByUserId(2L)).thenReturn(Optional.empty());
        when(connectionRepository.findActiveByUserOrderByCreatedAtDesc(2L))
                .thenReturn(List.of(connection(2L, 11L), connection(2L, 12L)));

        service().setTrip(2L, new PassportTripRequest(9L, "Nairobi",
                LocalDate.now().plusDays(5), null, null));

        ArgumentCaptor<Long> recipients = ArgumentCaptor.forClass(Long.class);
        verify(notificationService, times(2)).createNotification(
                recipients.capture(), eq(NotificationType.PASSPORT_UPDATED), anyString(),
                anyString(), eq(2L), eq("/member/2"));
        assertThat(recipients.getAllValues()).containsExactlyInAnyOrder(11L, 12L);
    }

    @Test
    void tripUpdateNotifiesEachPersonOnlyOnceWhenBothSidesAreListed() {
        allowPremiumEventsForUser(2L);
        user(2L, SubscriptionTier.GOLD);
        allowTripPersistence();
        when(tripRepository.findByUserId(2L)).thenReturn(Optional.empty());
        // The same pair stored in both directions must not produce two notifications.
        when(connectionRepository.findActiveByUserOrderByCreatedAtDesc(2L))
                .thenReturn(List.of(connection(2L, 11L), connection(11L, 2L)));

        service().setTrip(2L, new PassportTripRequest(9L, "Nairobi",
                LocalDate.now().plusDays(5), null, null));

        ArgumentCaptor<Long> recipients = ArgumentCaptor.forClass(Long.class);
        verify(notificationService, times(1)).createNotification(
                recipients.capture(), eq(NotificationType.PASSPORT_UPDATED), anyString(),
                anyString(), eq(2L), eq("/member/2"));
        assertThat(recipients.getAllValues()).containsExactly(11L);
    }

    @Test
    void tripUpdateNeverNotifiesTheTraveller() {
        denyPremiumEventsForUser(2L);
        user(2L, SubscriptionTier.GOLD);
        allowTripPersistence();
        when(tripRepository.findByUserId(2L)).thenReturn(Optional.empty());
        when(connectionRepository.findActiveByUserOrderByCreatedAtDesc(2L))
                .thenReturn(List.of(connection(2L, 2L)));

        service().setTrip(2L, new PassportTripRequest(9L, "Nairobi",
                LocalDate.now().plusDays(5), null, null));

        verify(notificationService, never()).createNotification(any(), any(), anyString(),
                anyString(), any(), anyString());
    }

    @Test
    void rejectsDepartureBeforeArrival() {
        denyPremiumEventsForUser(3L);
        user(3L, SubscriptionTier.GOLD);
        when(countryRepository.findById(9L)).thenReturn(Optional.of(kenya));

        assertThatThrownBy(() -> service().setTrip(3L,
                new PassportTripRequest(9L, "Nairobi", LocalDate.now().plusDays(10),
                        LocalDate.now().plusDays(3), null)))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("Departure");
    }

    @Test
    void rejectsTripFullyInThePast() {
        denyPremiumEventsForUser(4L);
        user(4L, SubscriptionTier.PLATINUM);
        when(countryRepository.findById(9L)).thenReturn(Optional.of(kenya));

        assertThatThrownBy(() -> service().setTrip(4L,
                new PassportTripRequest(9L, "Nairobi", LocalDate.now().minusDays(4), null, null)))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("past");
    }

    @Test
    void activeTripsSkipsExpiredTripsAndKeepsLiveOnes() {
        PassportTrip live = trip(1L, LocalDate.now().plusDays(3), null);
        PassportTrip expired = trip(2L, LocalDate.now().minusDays(30), LocalDate.now().minusDays(20));
        when(tripRepository.findByUserIdInAndActiveTrue(any())).thenReturn(List.of(live, expired));
        when(countryRepository.findById(9L)).thenReturn(Optional.of(kenya));

        Map<Long, PassportTripResponse> active = service().activeTrips(List.of(1L, 2L));

        assertThat(active).containsOnlyKeys(1L);
        assertThat(active.get(1L).destinationCountry()).isEqualTo("Kenya");
    }

    @Test
    void clearingRemovesStoredTrip() {
        PassportTrip trip = trip(5L, LocalDate.now().plusDays(1), null);
        when(tripRepository.findByUserId(5L)).thenReturn(Optional.of(trip));

        service().clear(5L);

        verify(tripRepository).delete(trip);
    }

    private PassportTrip trip(Long userId, LocalDate arrival, LocalDate departure) {
        PassportTrip trip = new PassportTrip();
        trip.setUserId(userId);
        trip.setDestinationCountryId(9L);
        trip.setDestinationCity("Nairobi");
        trip.setArrivalDate(arrival);
        trip.setDepartureDate(departure);
        trip.setActive(true);
        return trip;
    }
}
