package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.Connection;
import com.roadnet.model.DivorceRequest;
import com.roadnet.model.User;
import com.roadnet.model.enums.DivorceRequestStatus;
import com.roadnet.model.enums.NotificationType;
import com.roadnet.repository.ConnectionRepository;
import com.roadnet.repository.DivorceRequestRepository;
import com.roadnet.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpStatus;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * The connection dissolution contract.
 *
 * <p>Three things this is meant to protect: the two people on the connection
 * are the only ones who can touch its request, initiator and respondent cannot
 * use each other's verb, and a timeout resolves the request exactly like an
 * explicit accept does — same dissolution, same notifications, with the cause
 * recorded as {@code SYSTEM_AUTO_ACCEPT}.
 */
class DivorceServiceTest {

    private static final long CONNECTION_ID = 700L;
    private static final long REQUEST_ID = 910L;
    private static final long ALICE = 1L;
    private static final long BOB = 2L;
    private static final long OUTSIDER = 3L;

    private final DivorceRequestRepository divorceRequestRepository = mock(DivorceRequestRepository.class);
    private final ConnectionRepository connectionRepository = mock(ConnectionRepository.class);
    private final UserRepository userRepository = mock(UserRepository.class);
    private final NotificationService notificationService = mock(NotificationService.class);
    private final ChatEventService chatEventService = mock(ChatEventService.class);
    private final AuditService auditService = mock(AuditService.class);

    private DivorceService service() {
        return new DivorceService(divorceRequestRepository, connectionRepository, userRepository,
                notificationService, chatEventService, auditService, 7);
    }

    @BeforeEach
    void stubNamesAndSaves() {
        when(userRepository.findById(any())).thenAnswer(inv -> {
            User u = new User();
            u.setId(inv.getArgument(0));
            u.setDisplayName(((Long) inv.getArgument(0)) == ALICE ? "Alice" : "Bob");
            return Optional.of(u);
        });
        // A real save assigns the id; without it the broadcast below would be
        // handed a null and Map.of would refuse to build the event.
        when(divorceRequestRepository.save(any(DivorceRequest.class))).thenAnswer(inv -> {
            DivorceRequest r = inv.getArgument(0);
            if (r.getId() == null) {
                r.setId(REQUEST_ID);
            }
            return r;
        });
        when(connectionRepository.save(any(Connection.class)))
                .thenAnswer(inv -> inv.getArgument(0));
    }

    private Connection activeConnection() {
        Connection c = new Connection();
        c.setId(CONNECTION_ID);
        c.setUserAId(ALICE);
        c.setUserBId(BOB);
        c.setActive(true);
        return c;
    }

    private DivorceRequest pendingFromAlice() {
        DivorceRequest r = new DivorceRequest(CONNECTION_ID, ALICE, BOB, LocalDateTime.now().plusDays(7));
        r.setId(REQUEST_ID);
        r.setStatus(DivorceRequestStatus.PENDING);
        return r;
    }

    private void stubActiveConnection() {
        when(connectionRepository.findById(CONNECTION_ID)).thenReturn(Optional.of(activeConnection()));
    }

    private void stubRequest(DivorceRequest request) {
        when(divorceRequestRepository.findById(REQUEST_ID)).thenReturn(Optional.of(request));
        // State transitions read under a row lock; stub both so the lock path
        // and the plain read observe the same request.
        when(divorceRequestRepository.findByIdForUpdate(REQUEST_ID)).thenReturn(Optional.of(request));
    }

    // ── initiating ───────────────────────────────────────────────────────────

    @Test
    void initiatorOpensASevenDayRequestAndThePeerIsTold() {
        stubActiveConnection();
        when(divorceRequestRepository.findFirstByConnectionIdAndStatusOrderByCreatedAtDesc(
                eq(CONNECTION_ID), eq(DivorceRequestStatus.PENDING))).thenReturn(Optional.empty());

        var response = service().initiate(ALICE, CONNECTION_ID);

        ArgumentCaptor<DivorceRequest> saved = ArgumentCaptor.forClass(DivorceRequest.class);
        verify(divorceRequestRepository).save(saved.capture());
        assertThat(saved.getValue().getInitiatorUserId()).isEqualTo(ALICE);
        assertThat(saved.getValue().getRespondentUserId()).isEqualTo(BOB);
        assertThat(saved.getValue().getStatus()).isEqualTo(DivorceRequestStatus.PENDING);
        assertThat(saved.getValue().getDeadlineAt())
                .isBetween(LocalDateTime.now().plusDays(7).minusMinutes(1),
                        LocalDateTime.now().plusDays(7).plusMinutes(1));
        assertThat(response.get("canCancel")).isEqualTo(true);
        assertThat(response.get("canAccept")).isEqualTo(false);

        verify(notificationService).createNotification(eq(BOB), eq(NotificationType.DIVORCE_REQUESTED),
                any(), any(), any(), any());
        // Nothing about the connection moves until someone agrees.
        verify(connectionRepository, never()).save(any());
    }

    @Test
    void aSecondPendingRequestOnTheSameConnectionIsRejected() {
        stubActiveConnection();
        when(divorceRequestRepository.findFirstByConnectionIdAndStatusOrderByCreatedAtDesc(
                eq(CONNECTION_ID), eq(DivorceRequestStatus.PENDING)))
                .thenReturn(Optional.of(pendingFromAlice()));

        assertThatThrownBy(() -> service().initiate(ALICE, CONNECTION_ID))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("already have a request pending")
                .extracting(e -> ((ApiException) e).getStatus()).isEqualTo(HttpStatus.CONFLICT);
    }

    @Test
    void aStrangerCannotOpenARequestOnSomeoneElsesConnection() {
        Connection c = activeConnection();
        when(connectionRepository.findById(CONNECTION_ID)).thenReturn(Optional.of(c));

        assertThatThrownBy(() -> service().initiate(OUTSIDER, CONNECTION_ID))
                .isInstanceOf(ApiException.class)
                .extracting(e -> ((ApiException) e).getStatus()).isEqualTo(HttpStatus.FORBIDDEN);
        verify(divorceRequestRepository, never()).save(any());
    }

    @Test
    void aDissolvedConnectionTakesNoNewRequest() {
        Connection c = activeConnection();
        c.setActive(false);
        c.setDissolvedAt(LocalDateTime.now().minusHours(1));
        c.setDissolvedBy(String.valueOf(BOB));
        when(connectionRepository.findById(CONNECTION_ID)).thenReturn(Optional.of(c));

        assertThatThrownBy(() -> service().initiate(ALICE, CONNECTION_ID))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("already been dissolved")
                .extracting(e -> ((ApiException) e).getStatus()).isEqualTo(HttpStatus.BAD_REQUEST);
    }

    // ── cancelling ───────────────────────────────────────────────────────────

    @Test
    void onlyTheInitiatorCanCancelAndTheConnectionIsLeftIntact() {
        DivorceRequest request = pendingFromAlice();
        stubRequest(request);
        stubActiveConnection();

        var response = service().cancel(ALICE, REQUEST_ID);

        assertThat(request.getStatus()).isEqualTo(DivorceRequestStatus.CANCELLED);
        assertThat(request.getResolvedAt()).isNotNull();
        assertThat(response.get("status")).isEqualTo("CANCELLED");
        verify(connectionRepository, never()).save(any());
        verify(notificationService).createNotification(eq(BOB), eq(NotificationType.DIVORCE_CANCELLED),
                any(), any(), any(), any());
    }

    @Test
    void theRespondentCannotCancel() {
        stubRequest(pendingFromAlice());
        stubActiveConnection();

        assertThatThrownBy(() -> service().cancel(BOB, REQUEST_ID))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("Only the person who started")
                .extracting(e -> ((ApiException) e).getStatus()).isEqualTo(HttpStatus.FORBIDDEN);
    }

    // ── accepting ────────────────────────────────────────────────────────────

    @Test
    void theRespondentAcceptsAndTheConnectionIsDissolvedWithACause() {
        DivorceRequest request = pendingFromAlice();
        stubRequest(request);
        stubActiveConnection();

        var response = service().accept(BOB, REQUEST_ID);

        assertThat(request.getStatus()).isEqualTo(DivorceRequestStatus.ACCEPTED);
        assertThat(request.getResolvedAt()).isNotNull();
        assertThat(response.get("connectionActive")).isEqualTo(false);
        assertThat(response.get("connectionStatus")).isEqualTo("DISSOLVED");

        ArgumentCaptor<Connection> saved = ArgumentCaptor.forClass(Connection.class);
        verify(connectionRepository).save(saved.capture());
        assertThat(saved.getValue().isActive()).isFalse();
        assertThat(saved.getValue().getDissolvedBy()).isEqualTo(String.valueOf(BOB));
        assertThat(saved.getValue().getDissolvedAt()).isNotNull();
        assertThat(saved.getValue().getStatus()).isEqualTo("DISSOLVED");

        // Both people are told, not just the one who pressed the button.
        verify(notificationService).createNotification(eq(ALICE), eq(NotificationType.DIVORCE_COMPLETED),
                any(), any(), any(), any());
        verify(notificationService).createNotification(eq(BOB), eq(NotificationType.DIVORCE_COMPLETED),
                any(), any(), any(), any());
    }

    @Test
    void theInitiatorCannotAcceptTheirOwnRequest() {
        stubRequest(pendingFromAlice());
        stubActiveConnection();

        assertThatThrownBy(() -> service().accept(ALICE, REQUEST_ID))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("Only the person the request was sent to")
                .extracting(e -> ((ApiException) e).getStatus()).isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void aResolvedRequestCannotBeAcceptedAgain() {
        DivorceRequest request = pendingFromAlice();
        request.setStatus(DivorceRequestStatus.ACCEPTED);
        request.setResolvedAt(LocalDateTime.now());
        stubRequest(request);
        Connection dissolved = activeConnection();
        dissolved.setActive(false);
        dissolved.setDissolvedAt(LocalDateTime.now());
        when(connectionRepository.findById(CONNECTION_ID)).thenReturn(Optional.of(dissolved));

        assertThatThrownBy(() -> service().accept(BOB, REQUEST_ID))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("already been dissolved")
                .extracting(e -> ((ApiException) e).getStatus()).isEqualTo(HttpStatus.BAD_REQUEST);
        verify(connectionRepository, never()).save(any());
    }

    @Test
    void onlyTheTwoPeopleOnTheConnectionMayReadTheRequest() {
        stubRequest(pendingFromAlice());

        assertThatThrownBy(() -> service().getRequest(OUTSIDER, REQUEST_ID))
                .isInstanceOf(ApiException.class)
                .extracting(e -> ((ApiException) e).getStatus()).isEqualTo(HttpStatus.FORBIDDEN);
    }

    // ── the timeout sweep ────────────────────────────────────────────────────

    @Test
    void anOverdueRequestIsAutoAcceptedAndDissolvesTheConnectionLikeAnExplicitAccept() {
        DivorceRequest overdue = pendingFromAlice();
        overdue.setDeadlineAt(LocalDateTime.now().minusHours(1));
        when(divorceRequestRepository.findByStatusAndDeadlineAtBeforeOrderByDeadlineAtAsc(
                eq(DivorceRequestStatus.PENDING), any())).thenReturn(List.of(overdue));
        when(divorceRequestRepository.findByIdForUpdate(REQUEST_ID)).thenReturn(Optional.of(overdue));
        stubActiveConnection();

        int dissolved = service().autoAcceptExpired();

        assertThat(dissolved).isEqualTo(1);
        assertThat(overdue.getStatus()).isEqualTo(DivorceRequestStatus.AUTO_ACCEPTED);
        assertThat(overdue.getResolvedAt()).isNotNull();

        ArgumentCaptor<Connection> saved = ArgumentCaptor.forClass(Connection.class);
        verify(connectionRepository).save(saved.capture());
        assertThat(saved.getValue().isActive()).isFalse();
        assertThat(saved.getValue().getDissolvedBy()).isEqualTo(Connection.SYSTEM_AUTO_ACCEPT);
        assertThat(saved.getValue().getStatus()).isEqualTo("DISSOLVED");

        verify(notificationService).createNotification(eq(ALICE), eq(NotificationType.DIVORCE_COMPLETED),
                any(), any(), any(), any());
        verify(notificationService).createNotification(eq(BOB), eq(NotificationType.DIVORCE_COMPLETED),
                any(), any(), any(), any());
    }

    @Test
    void aRequestWhoseDeadlineHasNotPassedIsLeftAlone() {
        DivorceRequest stillOpen = pendingFromAlice();
        when(divorceRequestRepository.findByStatusAndDeadlineAtBeforeOrderByDeadlineAtAsc(
                eq(DivorceRequestStatus.PENDING), any())).thenReturn(List.of());

        assertThat(service().autoAcceptExpired()).isZero();
        assertThat(stillOpen.getStatus()).isEqualTo(DivorceRequestStatus.PENDING);
        verify(connectionRepository, never()).save(any());
    }

    @Test
    void theSweepClosesRatherThanRestatesAConnectionAlreadyEndedElsewhere() {
        DivorceRequest overdue = pendingFromAlice();
        overdue.setDeadlineAt(LocalDateTime.now().minusHours(1));
        when(divorceRequestRepository.findByStatusAndDeadlineAtBeforeOrderByDeadlineAtAsc(
                eq(DivorceRequestStatus.PENDING), any())).thenReturn(List.of(overdue));
        when(divorceRequestRepository.findByIdForUpdate(REQUEST_ID)).thenReturn(Optional.of(overdue));
        Connection alreadyGone = activeConnection();
        alreadyGone.setActive(false);
        when(connectionRepository.findById(CONNECTION_ID)).thenReturn(Optional.of(alreadyGone));

        int dissolved = service().autoAcceptExpired();

        assertThat(dissolved).isZero();
        assertThat(overdue.getStatus()).isEqualTo(DivorceRequestStatus.CANCELLED);
        verify(connectionRepository, never()).save(any());
        verify(notificationService, never()).createNotification(any(), any(), any(), any(), any(), any());
    }
}
