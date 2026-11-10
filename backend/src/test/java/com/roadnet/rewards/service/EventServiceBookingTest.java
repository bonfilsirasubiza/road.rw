package com.roadnet.rewards.service;

import com.roadnet.exception.ApiException;
import com.roadnet.service.AccessFormulaService;
import com.roadnet.model.User;
import com.roadnet.rewards.model.EventBooking;
import com.roadnet.rewards.model.EventBookingStatus;
import com.roadnet.rewards.model.EventCategory;
import com.roadnet.rewards.model.RoadEvent;
import com.roadnet.rewards.model.WalletLedgerEntry;
import com.roadnet.rewards.repository.EventBookingRepository;
import com.roadnet.rewards.repository.RoadEventRepository;
import com.roadnet.rewards.repository.SeatHoldRepository;
import com.roadnet.rewards.repository.WalletLedgerEntryRepository;
import com.roadnet.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Road Events: the two rules that decide whether the product can be defrauded.
 *
 * <p>1. A priced experience is charged. The booking endpoint's {@code useWallet}
 * flag defaulted to false, so a request that simply omitted the field — which is
 * exactly what the client did — booked a paid event for 0 RWF and skipped the
 * purchase-points award.
 *
 * <p>2. A ticket is not a check-in credential. Bookings used to copy the event's
 * own {@code qrSecret} into the member's ticket, so one member sharing their QR
 * let the next person record attendance and claim the points.
 */
class EventServiceBookingTest {

    private static final long USER_ID = 1L;
    private static final long EVENT_ID = 50L;
    private static final String VENUE_SECRET = "VENUE-123456";

    private final UserRepository userRepository = mock(UserRepository.class);
    private final RoadEventRepository eventRepository = mock(RoadEventRepository.class);
    private final EventBookingRepository bookingRepository = mock(EventBookingRepository.class);
    private final WalletLedgerEntryRepository ledgerRepository = mock(WalletLedgerEntryRepository.class);
    private final SeatHoldRepository holdRepository = mock(SeatHoldRepository.class);
    private final RewardsCoreService core = mock(RewardsCoreService.class);
    private final AccessFormulaService accessFormula = mock(AccessFormulaService.class);

    private EventService service() {
        return new EventService(userRepository, eventRepository, bookingRepository, ledgerRepository,
                core, accessFormula, holdRepository);
    }

    private RoadEvent event(long price) {
        RoadEvent e = new RoadEvent();
        e.setId(EVENT_ID);
e.setTitle("Lake Kivu Sunrise Run");
        e.setCity("Kigali");
        e.setCategory(EventCategory.ADVENTURE);
        e.setStartsAt(LocalDateTime.now().plusDays(3));
        e.setQrSecret(VENUE_SECRET);
        e.setPrice(price);
        e.setCapacity(50);
        e.setPointsAward(20);
        return e;
    }

    private User member(long walletBalance) {
        User u = new User();
        u.setId(USER_ID);
        u.setDisplayName("Diane");
        u.setWalletBalance(walletBalance);
        return u;
    }

    @BeforeEach
    void stubBookingCapacity() {
when(bookingRepository.countByEvent_Id(EVENT_ID)).thenReturn(0L);
        // The capacity check now takes a pessimistic row-lock on the event; the
        // mock must return the row or booking aborts before it starts.
        when(eventRepository.findWithLockById(EVENT_ID)).thenReturn(Optional.of(event(0L)));
        when(bookingRepository.save(any(EventBooking.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        // discountPercentFor is static and derives the discount from the
        // subscription tier, so a member on the free tier pays list price —
        // which is what makes the charge assertions below unambiguous.
        when(accessFormula.premiumEvents(any(), any())).thenReturn(true);
    }

    @Test
    void aPaidEventIssuesATicketThatIsNotTheVenueCheckInCode() {
        RoadEvent e = event(25000L);
        when(eventRepository.findById(EVENT_ID)).thenReturn(Optional.of(e));
        when(userRepository.findById(USER_ID)).thenReturn(Optional.of(member(100000L)));

        Map<String, Object> result = service().book(USER_ID, EVENT_ID, true, null);

        assertThat(result.get("bookingQr"))
                .as("the member-facing ticket must not be the code that mints attendance")
                .isNotNull()
                .isNotEqualTo(VENUE_SECRET);
    }

    @Test
    void aWalletBookingIsActuallyCharged() {
        RoadEvent e = event(25000L);
        when(eventRepository.findById(EVENT_ID)).thenReturn(Optional.of(e));
        when(userRepository.findById(USER_ID)).thenReturn(Optional.of(member(100000L)));

        Map<String, Object> result = service().book(USER_ID, EVENT_ID, true, null);

        assertThat(((Number) result.get("amountPaid")).longValue())
                .as("useWallet=true has to move money, not just record a zero-amount booking")
                .isEqualTo(25000L);
        assertThat(e.getPrice()).isEqualTo(25000.0);
    }

    @Test
    void aFreeEventIsNotCharged() {
        RoadEvent e = event(0L);
        when(eventRepository.findById(EVENT_ID)).thenReturn(Optional.of(e));
        when(userRepository.findById(USER_ID)).thenReturn(Optional.of(member(0L)));

        Map<String, Object> result = service().book(USER_ID, EVENT_ID, true, null);

        assertThat(((Number) result.get("amountPaid")).longValue()).isZero();
    }

    @Test
    void anInsufficientWalletIsRefusedWithTheAmounts() {
        RoadEvent e = event(25000L);
        when(eventRepository.findById(EVENT_ID)).thenReturn(Optional.of(e));
        when(userRepository.findById(USER_ID)).thenReturn(Optional.of(member(500L)));

        assertThatThrownBy(() -> service().book(USER_ID, EVENT_ID, true, null))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.BAD_REQUEST))
                .hasMessageContaining("25000");
    }

    @Test
    void aMembersOwnTicketCannotBeUsedToRecordTheirAttendance() {
        RoadEvent e = event(25000L);
        EventBooking booking = new EventBooking();
        booking.setEvent(e);
        booking.setUser(member(100000L));
        booking.setStatus(EventBookingStatus.BOOKED);
        booking.setQrCode("TICKET-ABC9876");

        when(eventRepository.findById(EVENT_ID)).thenReturn(Optional.of(e));
        when(bookingRepository.findByEvent_IdAndUser_Id(EVENT_ID, USER_ID))
                .thenReturn(Optional.of(booking));

        assertThatThrownBy(() -> service().checkIn(USER_ID, EVENT_ID, "TICKET-ABC9876"))
                .as("presenting your own ticket back is not proof you were at the venue")
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.BAD_REQUEST));

        verify(bookingRepository, never()).save(any(EventBooking.class));
        verify(core, never()).award(anyLong(), any(), anyString(), anyLong(), anyInt(), anyString());
    }

    @Test
    void theVenueCheckInCodeRecordsAttendance() {
        RoadEvent e = event(25000L);
        EventBooking booking = new EventBooking();
        booking.setEvent(e);
        booking.setUser(member(100000L));
        booking.setStatus(EventBookingStatus.BOOKED);

        when(eventRepository.findById(EVENT_ID)).thenReturn(Optional.of(e));
        when(bookingRepository.findByEvent_IdAndUser_Id(EVENT_ID, USER_ID))
                .thenReturn(Optional.of(booking));
        when(bookingRepository.save(any(EventBooking.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        Map<String, Object> out = service().checkIn(USER_ID, EVENT_ID, VENUE_SECRET);

        assertThat(booking.getStatus()).isEqualTo(EventBookingStatus.ATTENDED);
        assertThat(out.get("awarded")).isEqualTo(20);
    }

    @Test
    void pastEventsAreNotListedAsUpcoming() {
        RoadEvent finished = event(1000L);
        finished.setId(1L);
        finished.setStartsAt(LocalDateTime.now().minusDays(2));

        RoadEvent upcoming = event(2000L);
        upcoming.setId(2L);
        upcoming.setStartsAt(LocalDateTime.now().plusDays(1));

        when(eventRepository.findByActiveTrueOrderByStartsAtAsc()).thenReturn(java.util.List.of(finished, upcoming));

        var rows = service().list(USER_ID, null, null);

        assertThat(rows).hasSize(1);
        assertThat(rows.get(0).get("title")).isEqualTo("Lake Kivu Sunrise Run");
    }

    @Test
    void aVenueStillResolvesAPastEventForBookingLinks() {
        RoadEvent finished = event(1000L);
        finished.setId(1L);
        finished.setStartsAt(LocalDateTime.now().minusDays(2));
        when(eventRepository.findById(1L)).thenReturn(Optional.of(finished));

        assertThat(service().detail(USER_ID, 1L))
                .as("a member looking up an event they already booked must still resolve it")
                .containsEntry("title", "Lake Kivu Sunrise Run");
    }

    @Test
    void theLedgerRecordsTheDebit() {
        RoadEvent e = event(25000L);
        when(eventRepository.findById(EVENT_ID)).thenReturn(Optional.of(e));
        User u = member(100000L);
        when(userRepository.findById(USER_ID)).thenReturn(Optional.of(u));

        service().book(USER_ID, EVENT_ID, true, null);

        assertThat(u.getWalletBalance()).isEqualTo(75000L);
        verify(ledgerRepository).save(any(WalletLedgerEntry.class));
    }
}