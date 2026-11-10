package com.roadnet.service;

import com.roadnet.dto.IntroductionResponse;
import com.roadnet.exception.ApiException;
import com.roadnet.model.FriendRequest;
import com.roadnet.model.User;
import com.roadnet.model.enums.RequestStatus;
import com.roadnet.repository.ConnectionRepository;
import com.roadnet.repository.FriendRequestRepository;
import com.roadnet.repository.IntroductionRequestRepository;
import com.roadnet.repository.UserBlockRepository;
import com.roadnet.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Friend request handshakes, with emphasis on the re-ask path.
 *
 * <p>The database allows exactly one {@code friend_requests} row per
 * (sender, recipient). Asking a second time used to INSERT again whenever the
 * first attempt had been declined, cancelled or expired, which violated that
 * constraint and returned a 500 — while the expiry message the product shows
 * literally promises "send a new one if you are still interested". These tests
 * pin the reopen behaviour so that copy and code stay in agreement.
 */
class FriendServiceTest {

    private static final long SENDER_ID = 1L;
    private static final long RECIPIENT_ID = 2L;

    private final FriendRequestRepository friendRequestRepository = mock(FriendRequestRepository.class);
    private final IntroductionRequestRepository introductionRequestRepository =
            mock(IntroductionRequestRepository.class);
    private final ConnectionRepository connectionRepository = mock(ConnectionRepository.class);
    private final ConnectionService connectionService = mock(ConnectionService.class);
    private final UserRepository userRepository = mock(UserRepository.class);
    private final UserBlockRepository userBlockRepository = mock(UserBlockRepository.class);
    private final NotificationService notificationService = mock(NotificationService.class);
    private final RequestExpiryService requestExpiryService = mock(RequestExpiryService.class);
    private final AccessFormulaService accessFormulaService = mock(AccessFormulaService.class);

    private FriendService service() {
        return new FriendService(friendRequestRepository, introductionRequestRepository,
                connectionRepository, connectionService, userRepository, userBlockRepository,
                notificationService, requestExpiryService, accessFormulaService);
    }

    @BeforeEach
    void stubHappyPathPreconditions() {
        User sender = new User();
        sender.setId(SENDER_ID);
        sender.setDisplayName("Amina");

        User recipient = new User();
        recipient.setId(RECIPIENT_ID);
        recipient.setDisplayName("Eric");
        recipient.setProfileCompleted(true);

        when(userRepository.findById(SENDER_ID)).thenReturn(Optional.of(sender));
        when(userRepository.findById(RECIPIENT_ID)).thenReturn(Optional.of(recipient));
        when(userBlockRepository.existsByBlockerIdAndBlockedId(anyLong(), anyLong())).thenReturn(false);
        when(connectionService.hasActiveConnectionBetween(anyLong(), anyLong())).thenReturn(false);
        when(friendRequestRepository.findFirstBySenderIdAndRecipientIdAndStatus(
                anyLong(), anyLong(), any(RequestStatus.class))).thenReturn(Optional.empty());
        when(friendRequestRepository.save(any(FriendRequest.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
    }

    private FriendRequest closedRequest(RequestStatus status) {
        FriendRequest request = new FriendRequest(SENDER_ID, RECIPIENT_ID, "original note",
                LocalDateTime.now().plusDays(7));
        request.setId(99L);
        request.setStatus(status);
        request.setRespondedAt(LocalDateTime.now().minusDays(1));
        return request;
    }

    @Test
    void reaskingAfterADeclineReopensTheSameRow() {
        FriendRequest declined = closedRequest(RequestStatus.DECLINED);
        when(friendRequestRepository.findFirstBySenderIdAndRecipientIdOrderByCreatedAtDesc(
                SENDER_ID, RECIPIENT_ID)).thenReturn(Optional.of(declined));

        IntroductionResponse response = service()
                .sendFriendRequest(SENDER_ID, RECIPIENT_ID, "second attempt");

        // Reopened, not inserted: a second INSERT would break
        // uk_friend_request_pair and surface as a 500.
        verify(friendRequestRepository, never()).save(argThatIsNewRow());
        assertThat(declined.getStatus()).isEqualTo(RequestStatus.PENDING);
        assertThat(declined.getMessage()).isEqualTo("second attempt");
        assertThat(declined.getRespondedAt()).isNull();
        assertThat(declined.isExpired(LocalDateTime.now())).isFalse();
        assertThat(response).isNotNull();
    }

    @Test
    void reaskingAfterAnExpiredRequestRestoresAFreshExpiryWindow() {
        FriendRequest expired = closedRequest(RequestStatus.EXPIRED);
        LocalDateTime staleExpiry = LocalDateTime.now().minusDays(2);
        expired.setExpiresAt(staleExpiry);
        when(friendRequestRepository.findFirstBySenderIdAndRecipientIdOrderByCreatedAtDesc(
                SENDER_ID, RECIPIENT_ID)).thenReturn(Optional.of(expired));

        service().sendFriendRequest(SENDER_ID, RECIPIENT_ID, "still interested");

        assertThat(expired.getStatus()).isEqualTo(RequestStatus.PENDING);
        assertThat(expired.getExpiresAt())
                .isAfter(LocalDateTime.now())
                .as("the new attempt must be answerable for the next 7 days, not inherit the dead expiry");
    }

    @Test
    void reaskingKeepsTheOriginalNoteWhenTheNewOneIsBlank() {
        FriendRequest cancelled = closedRequest(RequestStatus.CANCELLED);
        when(friendRequestRepository.findFirstBySenderIdAndRecipientIdOrderByCreatedAtDesc(
                SENDER_ID, RECIPIENT_ID)).thenReturn(Optional.of(cancelled));

        service().sendFriendRequest(SENDER_ID, RECIPIENT_ID, "   ");

        assertThat(cancelled.getMessage())
                .as("a blank note should not wipe what the sender wrote the first time")
                .isEqualTo("original note");
    }

    @Test
    void reopeningClearsStaleConnectionId() {
        FriendRequest declined = closedRequest(RequestStatus.DECLINED);
        declined.setConnectionId(555L);
        when(friendRequestRepository.findFirstBySenderIdAndRecipientIdOrderByCreatedAtDesc(
                SENDER_ID, RECIPIENT_ID)).thenReturn(Optional.of(declined));

        service().sendFriendRequest(SENDER_ID, RECIPIENT_ID, "again");

        assertThat(declined.getConnectionId())
                .as("connectionId belonged to the closed attempt; leaving it set makes the new "
                        + "request look like it is already backed by a thread")
                .isNull();
    }

    @Test
    void askingWithNoPriorHistoryInsertsOneRow() {
        when(friendRequestRepository.findFirstBySenderIdAndRecipientIdOrderByCreatedAtDesc(
                SENDER_ID, RECIPIENT_ID)).thenReturn(Optional.empty());

        service().sendFriendRequest(SENDER_ID, RECIPIENT_ID, "hello");

        verify(friendRequestRepository, times(1)).save(argThatIsNewRow());
    }

    @Test
    void alreadyPendingResendIsIdempotent() {
        FriendRequest pending = new FriendRequest(SENDER_ID, RECIPIENT_ID, "note",
                LocalDateTime.now().plusDays(7));
        pending.setId(7L);
        when(friendRequestRepository.findFirstBySenderIdAndRecipientIdAndStatus(
                SENDER_ID, RECIPIENT_ID, RequestStatus.PENDING)).thenReturn(Optional.of(pending));

        IntroductionResponse response = service()
                .sendFriendRequest(SENDER_ID, RECIPIENT_ID, "note again");

        verify(friendRequestRepository, never()).save(any());
        assertThat(response).isNotNull();
    }

    @Test
    void alreadyConnectedIsRefused() {
        when(connectionService.hasActiveConnectionBetween(SENDER_ID, RECIPIENT_ID)).thenReturn(true);

        assertThatThrownBy(() -> service().sendFriendRequest(SENDER_ID, RECIPIENT_ID, "hi"))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.CONFLICT));
    }

    @Test
    void cannotAddYourself() {
        assertThatThrownBy(() -> service().sendFriendRequest(SENDER_ID, SENDER_ID, "hi"))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.BAD_REQUEST));
    }

    /**
     * The directory has to hand the client the id of the pending request, or the
     * Accept/Decline/Cancel buttons cannot call anything. This pins that contract
     * for both directions of the handshake.
     */
    @Test
    void directoryCarriesThePendingRequestIdInBothDirections() {
        User me = new User();
        me.setId(SENDER_ID);
        User other = new User();
        other.setId(RECIPIENT_ID);
        other.setDisplayName("Eric");
        other.setProfileCompleted(true);

        // Eric sent us a request and is waiting on our answer. Rows are keyed by
        // the other person, so an incoming request is keyed by the caller's id.
        FriendRequest incoming = new FriendRequest(RECIPIENT_ID, SENDER_ID, "hi",
                LocalDateTime.now().plusDays(7));
        incoming.setId(42L);

        when(userRepository.existsById(SENDER_ID)).thenReturn(true);
        when(userRepository.findDiscoverableDirectory(any(), any(), any()))
                .thenReturn(List.of(other));
        when(userBlockRepository.findByBlockerIdOrBlockedId(anyLong(), anyLong())).thenReturn(List.of());
        when(connectionService.getActiveConnections(SENDER_ID)).thenReturn(List.of());
        when(accessFormulaService.isRoadManagerEligible(any(User.class))).thenReturn(false);
        when(friendRequestRepository.findPendingForUser(SENDER_ID)).thenReturn(List.of(incoming));

        Map<String, Object> result = service().getFriendDirectory(SENDER_ID, null, null, 0, 24);

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> people = (List<Map<String, Object>>) result.get("people");
        assertThat(people).hasSize(1);
        Map<String, Object> row = people.get(0);

        assertThat(row.get("status")).isEqualTo("PENDING_RECEIVED");
        assertThat(row.get("requestId"))
                .as("the client can only accept, decline or cancel with this id")
                .isEqualTo(42L);
    }

    @Test
    void directoryCarriesTheSentRequestIdSoItCanBeCancelled() {
        User other = new User();
        other.setId(RECIPIENT_ID);
        other.setProfileCompleted(true);

        FriendRequest outgoing = new FriendRequest(SENDER_ID, RECIPIENT_ID, "note",
                LocalDateTime.now().plusDays(7));
        outgoing.setId(41L);

        when(userRepository.existsById(SENDER_ID)).thenReturn(true);
        when(userRepository.findDiscoverableDirectory(any(), any(), any())).thenReturn(List.of(other));
        when(userBlockRepository.findByBlockerIdOrBlockedId(anyLong(), anyLong())).thenReturn(List.of());
        when(connectionService.getActiveConnections(SENDER_ID)).thenReturn(List.of());
        when(accessFormulaService.isRoadManagerEligible(any(User.class))).thenReturn(false);
        when(friendRequestRepository.findPendingForUser(SENDER_ID)).thenReturn(List.of(outgoing));

        Map<String, Object> result = service().getFriendDirectory(SENDER_ID, null, null, 0, 24);

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> people = (List<Map<String, Object>>) result.get("people");
        Map<String, Object> row = people.get(0);

        assertThat(row.get("status")).isEqualTo("PENDING_SENT");
        assertThat(row.get("requestId")).isEqualTo(41L);
    }

    @Test
    void directoryOmitsRequestIdWhenNothingIsPending() {
        User other = new User();
        other.setId(RECIPIENT_ID);
        other.setProfileCompleted(true);

        when(userRepository.existsById(SENDER_ID)).thenReturn(true);
        when(userRepository.findDiscoverableDirectory(any(), any(), any())).thenReturn(List.of(other));
        when(userBlockRepository.findByBlockerIdOrBlockedId(anyLong(), anyLong())).thenReturn(List.of());
        when(connectionService.getActiveConnections(SENDER_ID)).thenReturn(List.of());
        when(accessFormulaService.isRoadManagerEligible(any(User.class))).thenReturn(false);
        when(friendRequestRepository.findPendingForUser(SENDER_ID)).thenReturn(List.of());

        Map<String, Object> result = service().getFriendDirectory(SENDER_ID, null, null, 0, 24);

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> people = (List<Map<String, Object>>) result.get("people");
        assertThat(people.get(0).get("status")).isEqualTo("NONE");
        assertThat(people.get(0))
                .as("an addable row must not advertise an id it does not have")
                .doesNotContainKey("requestId");
    }

    /** Matches a brand-new row, i.e. the INSERT that must never happen on a re-ask. */
    private static FriendRequest argThatIsNewRow() {
        return org.mockito.ArgumentMatchers.argThat(request -> request.getId() == null);
    }
}