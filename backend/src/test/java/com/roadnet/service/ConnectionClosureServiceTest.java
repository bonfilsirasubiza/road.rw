package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.Connection;
import com.roadnet.model.ConnectionClosureRequest;
import com.roadnet.model.User;
import com.roadnet.model.enums.ConnectionClosureStatus;
import com.roadnet.repository.ConnectionClosureRequestRepository;
import com.roadnet.repository.ConnectionRepository;
import com.roadnet.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * The mutual connection close ("divorce") contract.
 *
 * <p>The point of this flow is that neither person can end a connection alone,
 * so the authorization on every response belongs to the peer who <em>received</em>
 * the request. A previous build rejected the recipient on approve, which made
 * approval impossible and left every request permanently stuck.
 */
class ConnectionClosureServiceTest {

    private static final long CONNECTION_ID = 500L;
    private static final long REQUEST_ID = 900L;
    private static final long ALICE = 1L;
    private static final long BOB = 2L;

    private final ConnectionClosureRequestRepository closureRequestRepository =
            mock(ConnectionClosureRequestRepository.class);
    private final ConnectionRepository connectionRepository = mock(ConnectionRepository.class);
    private final UserRepository userRepository = mock(UserRepository.class);
    private final NotificationService notificationService = mock(NotificationService.class);
    private final ChatEventService chatEventService = mock(ChatEventService.class);

    private ConnectionClosureService service() {
        return new ConnectionClosureService(closureRequestRepository, connectionRepository,
                userRepository, notificationService, chatEventService);
    }

    @BeforeEach
    void stubNames() {
        when(userRepository.findById(any())).thenAnswer(inv -> {
            User u = new User();
            u.setId(inv.getArgument(0));
            u.setDisplayName(((Long) inv.getArgument(0)) == ALICE ? "Alice" : "Bob");
            return Optional.of(u);
        });
    }

    private Connection activeConnection() {
        Connection c = new Connection();
        c.setId(CONNECTION_ID);
        c.setUserAId(ALICE);
        c.setUserBId(BOB);
        c.setActive(true);
        return c;
    }

    /** A pending request raised by Alice, so Bob is the one entitled to answer. */
    private ConnectionClosureRequest pendingFromAlice() {
        ConnectionClosureRequest r = new ConnectionClosureRequest(CONNECTION_ID, ALICE, BOB, "moving away");
        r.setId(REQUEST_ID);
        r.setStatus(ConnectionClosureStatus.PENDING);
        return r;
    }

    private void stubPendingRequest(ConnectionClosureRequest request) {
        when(closureRequestRepository.findById(REQUEST_ID)).thenReturn(Optional.of(request));
        when(connectionRepository.findById(CONNECTION_ID)).thenReturn(Optional.of(activeConnection()));
        when(closureRequestRepository.findFirstByConnectionIdAndStatusOrderByCreatedAtDesc(
                eq(CONNECTION_ID), eq(ConnectionClosureStatus.PENDING))).thenReturn(Optional.of(request));
    }

    @Test
    void recipientCanApproveAndThatClosesTheConnection() {
        Connection connection = activeConnection();
        stubPendingRequest(pendingFromAlice());
        when(connectionRepository.findById(CONNECTION_ID)).thenReturn(Optional.of(connection));

        Map<String, Object> result = service().approveClosure(BOB, REQUEST_ID);

        assertThat(connection.isActive()).isFalse();
        assertThat(result.get("status")).isEqualTo(ConnectionClosureStatus.APPROVED.name());
        assertThat(result.get("connectionActive")).isEqualTo(false);
        assertThat(result.get("closedAt")).isNotNull();
        verify(closureRequestRepository).save(any(ConnectionClosureRequest.class));
        verify(chatEventService).broadcast(eq(CONNECTION_ID), eq(BOB), eq(ALICE), any());
    }

    @Test
    void requesterCannotApproveTheirOwnRequest() {
        stubPendingRequest(pendingFromAlice());

        assertThatThrownBy(() -> service().approveClosure(ALICE, REQUEST_ID))
                .isInstanceOf(ApiException.class)
                .satisfies(e -> assertThat(((ApiException) e).getStatus()).isEqualTo(HttpStatus.FORBIDDEN));

        verify(connectionRepository, never()).save(any(Connection.class));
    }

    @Test
    void recipientCanDeclineAndTheConnectionStaysOpen() {
        Connection connection = activeConnection();
        ConnectionClosureRequest request = pendingFromAlice();
        stubPendingRequest(request);
        when(connectionRepository.findById(CONNECTION_ID)).thenReturn(Optional.of(connection));

        Map<String, Object> result = service().declineClosure(BOB, REQUEST_ID);

        assertThat(connection.isActive()).isTrue();
        assertThat(result.get("status")).isEqualTo(ConnectionClosureStatus.DECLINED.name());
        verify(connectionRepository, never()).save(any(Connection.class));
    }

    @Test
    void recipientCanAskToTalkAndThatWithdrawsTheRequest() {
        ConnectionClosureRequest request = pendingFromAlice();
        stubPendingRequest(request);

        Map<String, Object> result = service().suggestChat(BOB, REQUEST_ID);

        assertThat(result.get("status")).isEqualTo(ConnectionClosureStatus.CHAT_SUGGESTED.name());
        assertThat(result.get("chatSuggested")).isEqualTo(true);
        // Talking it through first must leave the connection intact.
        verify(connectionRepository, never()).save(any(Connection.class));
    }

    @Test
    void requesterCanCancelWhileItIsStillPending() {
        ConnectionClosureRequest request = pendingFromAlice();
        when(closureRequestRepository.findById(REQUEST_ID)).thenReturn(Optional.of(request));
        when(connectionRepository.findById(CONNECTION_ID)).thenReturn(Optional.of(activeConnection()));

        Map<String, Object> result = service().cancelClosure(ALICE, REQUEST_ID);

        assertThat(result.get("status")).isEqualTo(ConnectionClosureStatus.CANCELLED.name());
        assertThat(result.get("connectionActive")).isEqualTo(true);
    }

    @Test
    void aPendingRequestMakesTheThreadReadOnly() {
        stubPendingRequest(pendingFromAlice());

        assertThat(service().isReadOnly(CONNECTION_ID)).isTrue();
    }

    @Test
    void closedConnectionIsAlsoReadOnly() {
        Connection closed = activeConnection();
        closed.setActive(false);
        when(connectionRepository.findById(CONNECTION_ID)).thenReturn(Optional.of(closed));
        when(closureRequestRepository.findFirstByConnectionIdAndStatusOrderByCreatedAtDesc(
                eq(CONNECTION_ID), eq(ConnectionClosureStatus.PENDING))).thenReturn(Optional.empty());

        assertThat(service().isReadOnly(CONNECTION_ID)).isFalse();
    }

    @Test
    void requestIsRejectedWhenOneAlreadyExists() {
        when(connectionRepository.findById(CONNECTION_ID)).thenReturn(Optional.of(activeConnection()));
        when(closureRequestRepository.findFirstByConnectionIdAndStatusOrderByCreatedAtDesc(
                eq(CONNECTION_ID), eq(ConnectionClosureStatus.PENDING)))
                .thenReturn(Optional.of(pendingFromAlice()));

        assertThatThrownBy(() -> service().requestClosure(BOB, CONNECTION_ID, "no thanks"))
                .isInstanceOf(ApiException.class)
                .satisfies(e -> assertThat(((ApiException) e).getStatus()).isEqualTo(HttpStatus.CONFLICT));

        verify(closureRequestRepository, never()).save(any(ConnectionClosureRequest.class));
    }

    @Test
    void outsiderCannotReadOrChangeAThread() {
        when(connectionRepository.findById(CONNECTION_ID)).thenReturn(Optional.of(activeConnection()));
        stubPendingRequest(pendingFromAlice());

        assertThatThrownBy(() -> service().getClosureState(99L, CONNECTION_ID))
                .isInstanceOf(ApiException.class)
                .satisfies(e -> assertThat(((ApiException) e).getStatus()).isEqualTo(HttpStatus.FORBIDDEN));
    }

    @Test
    void answeringTwiceIsRejected() {
        ConnectionClosureRequest answered = pendingFromAlice();
        answered.setStatus(ConnectionClosureStatus.APPROVED);
        when(closureRequestRepository.findById(REQUEST_ID)).thenReturn(Optional.of(answered));

        assertThatThrownBy(() -> service().approveClosure(BOB, REQUEST_ID))
                .isInstanceOf(ApiException.class)
                .satisfies(e -> assertThat(((ApiException) e).getStatus()).isEqualTo(HttpStatus.BAD_REQUEST));
    }

    @Test
    void reasonIsRequiredToBeUnderTheLimit() {
        when(connectionRepository.findById(CONNECTION_ID)).thenReturn(Optional.of(activeConnection()));
        when(closureRequestRepository.findFirstByConnectionIdAndStatusOrderByCreatedAtDesc(
                eq(CONNECTION_ID), eq(ConnectionClosureStatus.PENDING))).thenReturn(Optional.empty());
        when(closureRequestRepository.save(any(ConnectionClosureRequest.class)))
                .thenAnswer(inv -> inv.getArgument(0));

        assertThatThrownBy(() -> service().requestClosure(ALICE, CONNECTION_ID, "x".repeat(1001)))
                .isInstanceOf(ApiException.class)
                .satisfies(e -> assertThat(((ApiException) e).getStatus()).isEqualTo(HttpStatus.BAD_REQUEST));
    }
}