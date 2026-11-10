package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.Connection;
import com.roadnet.model.ConnectionClosureRequest;
import com.roadnet.model.User;
import com.roadnet.model.enums.ConnectionClosureStatus;
import com.roadnet.model.enums.NotificationType;
import com.roadnet.repository.ConnectionClosureRequestRepository;
import com.roadnet.repository.ConnectionRepository;
import com.roadnet.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * The mutual "close connection" (divorce) flow.
 *
 * <p>The safety {@code unmatch} action remains available for situations that
 * need to end the connection immediately. This flow is for the ordinary case
 * where one person wants to end things and the other person is entitled to know
 * why and to have a say:
 *
 * <ol>
 *   <li>The requester asks to close the connection. The conversation becomes
 *       read-only for both people so nothing further is said before the peer has
 *       responded.</li>
 *   <li>The peer can <b>approve</b> (connection closed), <b>decline</b> (the
 *       connection continues) or <b>suggest a chat</b> (they want to talk it
 *       through first — the request is withdrawn and the chat reopens).</li>
 *   <li>The requester can cancel while it is still pending.</li>
 * </ol>
 */
@Service
public class ConnectionClosureService {

    private final ConnectionClosureRequestRepository closureRequestRepository;
    private final ConnectionRepository connectionRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final ChatEventService chatEventService;

    public ConnectionClosureService(ConnectionClosureRequestRepository closureRequestRepository,
                                    ConnectionRepository connectionRepository,
                                    UserRepository userRepository,
                                    NotificationService notificationService,
                                    ChatEventService chatEventService) {
        this.closureRequestRepository = closureRequestRepository;
        this.connectionRepository = connectionRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
        this.chatEventService = chatEventService;
    }

    @Transactional
    public Map<String, Object> requestClosure(Long userId, Long connectionId, String reason) {
        Connection connection = requireConnection(connectionId, userId);
        if (!connection.isActive()) {
            throw new ApiException("This connection is already closed", HttpStatus.BAD_REQUEST);
        }

        Long peerId = peerOf(connection, userId);

        closureRequestRepository
                .findFirstByConnectionIdAndStatusOrderByCreatedAtDesc(connectionId, ConnectionClosureStatus.PENDING)
                .ifPresent(existing -> {
                    throw new ApiException(existing.getRequesterId().equals(userId)
                            ? "You have already asked to close this connection"
                            : "This person has already asked to close the connection", HttpStatus.CONFLICT);
                });

        String trimmed = reason == null ? null : reason.trim();
        if (trimmed != null && trimmed.length() > 1000) {
            throw new ApiException("Reason must be 1000 characters or fewer", HttpStatus.BAD_REQUEST);
        }

        ConnectionClosureRequest request = new ConnectionClosureRequest(connectionId, userId, peerId, trimmed);
        ConnectionClosureRequest saved = closureRequestRepository.save(request);

        String peerName = displayNameOf(peerId);
        notificationService.createNotification(
                peerId,
                NotificationType.CONNECTION_CLOSE_REQUESTED,
                "Connection close request",
                displayNameOf(userId) + " would like to close your connection. You can approve, decline, "
                        + "or ask to chat it through first.",
                saved.getId(),
                "/connection");

        broadcast(connection, "connection_close_requested", userId, Map.of(
                "type", "connection_close_requested",
                "requestId", saved.getId(),
                "requesterName", displayNameOf(userId),
                "reason", trimmed == null ? "" : trimmed,
                "peerName", peerName));

        return toResponse(saved, connection, userId);
    }

    @Transactional
    public Map<String, Object> approveClosure(Long userId, Long requestId) {
        ConnectionClosureRequest request = loadPending(requestId, userId);
        // Only the peer who received the request can approve it. The requester
        // must withdraw via cancelClosure instead of approving their own ask.
        if (request.getRequesterId().equals(userId)) {
            throw new ApiException("Not authorized to approve this request", HttpStatus.FORBIDDEN);
        }

        Connection connection = connectionRepository.findById(request.getConnectionId())
                .orElseThrow(() -> new ApiException("Connection not found", HttpStatus.NOT_FOUND));

        request.setStatus(ConnectionClosureStatus.APPROVED);
        request.setRespondedAt(LocalDateTime.now());
        request.setClosedAt(LocalDateTime.now());
        closureRequestRepository.save(request);

        connection.setActive(false);
        connectionRepository.save(connection);

        String closerName = displayNameOf(userId);
        notificationService.createNotification(
                request.getRequesterId(),
                NotificationType.CONNECTION_CLOSE_APPROVED,
                "Connection closed",
                closerName + " approved closing the connection. Your chat history stays available.",
                request.getConnectionId(),
                "/connection");

        broadcast(connection, "connection_closed", userId, Map.of(
                "type", "connection_closed",
                "requestId", request.getId(),
                "approvedBy", closerName));

        return toResponse(request, connection, userId);
    }

    @Transactional
    public Map<String, Object> declineClosure(Long userId, Long requestId) {
        ConnectionClosureRequest request = loadPending(requestId, userId);
        if (request.getRequesterId().equals(userId)) {
            throw new ApiException("Not authorized to decline this request", HttpStatus.FORBIDDEN);
        }
        Connection connection = requireConnection(request.getConnectionId(), userId);

        request.setStatus(ConnectionClosureStatus.DECLINED);
        request.setRespondedAt(LocalDateTime.now());
        closureRequestRepository.save(request);

        notificationService.createNotification(
                request.getRequesterId(),
                NotificationType.CONNECTION_CLOSE_DECLINED,
                "Close request declined",
                displayNameOf(userId) + " would like to keep the connection open.",
                request.getConnectionId(),
                "/connection");

        broadcast(connection, "connection_close_declined", userId, Map.of(
                "type", "connection_close_declined",
                "requestId", request.getId(),
                "declinedBy", displayNameOf(userId)));

        return toResponse(request, connection, userId);
    }

    /**
     * The peer prefers to talk it through. The pending request is withdrawn and
     * the chat reopens so the two of them can speak freely.
     */
    @Transactional
    public Map<String, Object> suggestChat(Long userId, Long requestId) {
        ConnectionClosureRequest request = loadPending(requestId, userId);
        if (request.getRequesterId().equals(userId)) {
            throw new ApiException("Only the person receiving the request can ask to chat", HttpStatus.FORBIDDEN);
        }
        Connection connection = requireConnection(request.getConnectionId(), userId);

        request.setStatus(ConnectionClosureStatus.CHAT_SUGGESTED);
        request.setChatSuggested(true);
        request.setRespondedAt(LocalDateTime.now());
        closureRequestRepository.save(request);

        notificationService.createNotification(
                request.getRequesterId(),
                NotificationType.CONNECTION_CHAT_SUGGESTED,
                "They would like to chat first",
                displayNameOf(userId) + " would like to talk before the connection is closed. Your chat is open again.",
                request.getConnectionId(),
                "/connection");

        broadcast(connection, "connection_chat_suggested", userId, Map.of(
                "type", "connection_chat_suggested",
                "requestId", request.getId(),
                "suggestedBy", displayNameOf(userId)));

        return toResponse(request, connection, userId);
    }

    @Transactional
    public Map<String, Object> cancelClosure(Long userId, Long requestId) {
        ConnectionClosureRequest request = closureRequestRepository.findById(requestId)
                .orElseThrow(() -> new ApiException("Close request not found", HttpStatus.NOT_FOUND));
        if (!request.getRequesterId().equals(userId)) {
            throw new ApiException("Only the person who asked can cancel this request", HttpStatus.FORBIDDEN);
        }
        if (request.getStatus() != ConnectionClosureStatus.PENDING) {
            throw new ApiException("This request has already been answered", HttpStatus.BAD_REQUEST);
        }
        Connection connection = requireConnection(request.getConnectionId(), userId);

        request.setStatus(ConnectionClosureStatus.CANCELLED);
        request.setRespondedAt(LocalDateTime.now());
        closureRequestRepository.save(request);

        notificationService.createNotification(
                request.getRecipientId(),
                NotificationType.CONNECTION_CLOSE_CANCELLED,
                "Close request withdrawn",
                displayNameOf(userId) + " withdrew the request to close the connection.",
                request.getConnectionId(),
                "/connection");

        broadcast(connection, "connection_close_cancelled", userId, Map.of(
                "type", "connection_close_cancelled",
                "requestId", request.getId()));

        return toResponse(request, connection, userId);
    }

    /**
     * The closure state the chat UI needs on open: is a close request pending,
     * who asked, did the peer ask to talk, and is the thread writable.
     */
    @Transactional(readOnly = true)
    public Map<String, Object> getClosureState(Long userId, Long connectionId) {
        Connection connection = requireConnection(connectionId, userId);
        ConnectionClosureRequest pending = closureRequestRepository
                .findFirstByConnectionIdAndStatusOrderByCreatedAtDesc(connectionId, ConnectionClosureStatus.PENDING)
                .orElse(null);

        Map<String, Object> state = new LinkedHashMap<>();
        state.put("connectionId", connectionId);
        state.put("active", connection.isActive());
        // Read-only while a close request is open, so the reply cannot be made
        // out of spite before the peer has answered.
        state.put("readOnly", pending != null || !connection.isActive());
        state.put("pending", pending == null ? null : toResponse(pending, connection, userId));
        return state;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getPendingClosures(Long userId) {
        List<Map<String, Object>> out = new ArrayList<>();
        for (ConnectionClosureRequest request : closureRequestRepository.findPendingForUser(userId)) {
            Connection connection = connectionRepository.findById(request.getConnectionId()).orElse(null);
            out.add(toResponse(request, connection, userId));
        }
        return out;
    }

    /** True when a close request is open on this thread — used to force read-only. */
    @Transactional(readOnly = true)
    public boolean isReadOnly(Long connectionId) {
        return closureRequestRepository
                .findFirstByConnectionIdAndStatusOrderByCreatedAtDesc(connectionId, ConnectionClosureStatus.PENDING)
                .isPresent();
    }

    private Map<String, Object> toResponse(ConnectionClosureRequest request, Connection connection, Long userId) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", request.getId());
        row.put("connectionId", request.getConnectionId());
        row.put("requesterId", request.getRequesterId());
        row.put("requesterName", displayNameOf(request.getRequesterId()));
        row.put("recipientId", request.getRecipientId());
        row.put("recipientName", displayNameOf(request.getRecipientId()));
        row.put("status", request.getStatus().name());
        row.put("reason", request.getReason());
        row.put("chatSuggested", request.isChatSuggested());
        row.put("createdAt", request.getCreatedAt() == null ? null : request.getCreatedAt().toString());
        row.put("respondedAt", request.getRespondedAt() == null ? null : request.getRespondedAt().toString());
        row.put("closedAt", request.getClosedAt() == null ? null : request.getClosedAt().toString());
        // Lets the UI show the right buttons without re-deriving who asked.
        row.put("requestedByMe", request.getRequesterId().equals(userId));
        row.put("connectionActive", connection != null && connection.isActive());
        return row;
    }

    private ConnectionClosureRequest loadPending(Long requestId, Long userId) {
        ConnectionClosureRequest request = closureRequestRepository.findById(requestId)
                .orElseThrow(() -> new ApiException("Close request not found", HttpStatus.NOT_FOUND));
        boolean participant = request.getRequesterId().equals(userId)
                || request.getRecipientId().equals(userId);
        if (!participant) {
            throw new ApiException("Not authorized to act on this request", HttpStatus.FORBIDDEN);
        }
        if (request.getStatus() != ConnectionClosureStatus.PENDING) {
            throw new ApiException("This request has already been answered", HttpStatus.BAD_REQUEST);
        }
        return request;
    }

    private Connection requireConnection(Long connectionId, Long userId) {
        Connection connection = connectionRepository.findById(connectionId)
                .orElseThrow(() -> new ApiException("Connection not found", HttpStatus.NOT_FOUND));
        if (!connection.getUserAId().equals(userId) && !connection.getUserBId().equals(userId)) {
            throw new ApiException("Not authorized for this connection", HttpStatus.FORBIDDEN);
        }
        return connection;
    }

    private Long peerOf(Connection connection, Long userId) {
        return connection.getUserAId().equals(userId) ? connection.getUserBId() : connection.getUserAId();
    }

    private String displayNameOf(Long userId) {
        return userRepository.findById(userId).map(User::getDisplayName).orElse("Someone");
    }

    /**
     * Pushes a lifecycle event to both people on the thread so the chat header
     * and composer react without a refresh.
     */
    private void broadcast(Connection connection, String type, Long senderId, Map<String, Object> extra) {
        Map<String, Object> event = new LinkedHashMap<>(extra);
        event.put("type", type);
        event.put("connectionId", connection.getId());
        event.put("userId", senderId);
        chatEventService.broadcast(connection.getId(), senderId, peerOf(connection, senderId), event);
    }
}
