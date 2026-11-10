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
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Ending a connection ("divorce"): one member asks, the other answers.
 *
 * <p>Unlike the safety unmatch — unilateral and immediate — and unlike the older
 * mutual close flow, a pending request here changes nothing about the
 * relationship itself. The connection stays active, the same thread stays
 * writable so the two can talk the decision through, and the request sits open
 * until either the respondent accepts it or the deadline passes and the
 * scheduler accepts it for them. Only the initiator can withdraw it.
 *
 * <p>Dissolution is always a soft state change: {@code active} flips to false
 * and the cause is recorded on the connection. The row is never deleted, so the
 * historical record survives exactly like every other transition in this
 * system.
 */
@Service
public class DivorceService {

    private static final Logger log = LoggerFactory.getLogger(DivorceService.class);

    private final DivorceRequestRepository divorceRequestRepository;
    private final ConnectionRepository connectionRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final ChatEventService chatEventService;
    private final AuditService auditService;
    private final int deadlineDays;

    /** Sentinel actor id for system-initiated transitions (no human admin). */
    private static final long SYSTEM_ACTOR_ID = 0L;

    public DivorceService(DivorceRequestRepository divorceRequestRepository,
                          ConnectionRepository connectionRepository,
                          UserRepository userRepository,
                          NotificationService notificationService,
                          ChatEventService chatEventService,
                          AuditService auditService,
                          @Value("${roadnet.divorce.deadline-days:7}") int deadlineDays) {
        this.divorceRequestRepository = divorceRequestRepository;
        this.connectionRepository = connectionRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
        this.chatEventService = chatEventService;
        this.auditService = auditService;
        this.deadlineDays = deadlineDays;
    }

    /**
     * The initiator opens a request. The connection is untouched — only the
     * pending record and a notification to the peer are written.
     */
    @Transactional
    public Map<String, Object> initiate(Long userId, Long connectionId) {
        Connection connection = requireConnection(connectionId, userId);
        requireOpen(connection);

        divorceRequestRepository
                .findFirstByConnectionIdAndStatusOrderByCreatedAtDesc(connectionId, DivorceRequestStatus.PENDING)
                .ifPresent(existing -> {
                    throw new ApiException(existing.getInitiatorUserId().equals(userId)
                            ? "You already have a request pending on this connection"
                            : "They have already asked to end this connection", HttpStatus.CONFLICT);
                });

        Long peerId = peerOf(connection, userId);
        LocalDateTime deadline = LocalDateTime.now().plusDays(deadlineDays);
        DivorceRequest saved = divorceRequestRepository.save(
                new DivorceRequest(connectionId, userId, peerId, deadline));

        notificationService.createNotification(
                peerId,
                NotificationType.DIVORCE_REQUESTED,
                "Request to end your connection",
                displayNameOf(userId) + " has asked to end your connection. You have " + deadlineDays
                        + " days to respond — say yes and it ends, or do nothing and it ends automatically. "
                        + "Your chat stays open either way.",
                saved.getId(),
                NotificationAction.chat(connectionId));

        broadcast(connection, Map.of(
                "requestId", saved.getId(),
                "status", saved.getStatus().name(),
                "actorId", String.valueOf(userId),
                "deadlineAt", saved.getDeadlineAt().toString()));

        return toResponse(saved, connection, userId);
    }

    /** The initiator withdraws it. The connection is left exactly as it was. */
    @Transactional
    public Map<String, Object> cancel(Long userId, Long requestId) {
        DivorceRequest request = requireRequestForUpdate(requestId);
        requireParticipant(request, userId);
        if (!request.getInitiatorUserId().equals(userId)) {
            throw new ApiException("Only the person who started this request can cancel it",
                    HttpStatus.FORBIDDEN);
        }
        Connection connection = requireConnection(request.getConnectionId(), userId);
        requireOpen(connection);
        requirePending(request);

        request.setStatus(DivorceRequestStatus.CANCELLED);
        request.setResolvedAt(LocalDateTime.now());
        divorceRequestRepository.save(request);

        notificationService.createNotification(
                request.getRespondentUserId(),
                NotificationType.DIVORCE_CANCELLED,
                "Request to end your connection withdrawn",
                displayNameOf(userId) + " withdrew the request. Your connection continues as before.",
                connection.getId(),
                NotificationAction.chat(connection.getId()));

        broadcast(connection, Map.of(
                "requestId", request.getId(),
                "status", request.getStatus().name(),
                "actorId", String.valueOf(userId)));

        return toResponse(request, connection, userId);
    }

    /** The respondent agrees. The connection dissolves immediately. */
    @Transactional
    public Map<String, Object> accept(Long userId, Long requestId) {
        DivorceRequest request = requireRequestForUpdate(requestId);
        requireParticipant(request, userId);
        if (!request.getRespondentUserId().equals(userId)) {
            throw new ApiException("Only the person the request was sent to can accept it",
                    HttpStatus.FORBIDDEN);
        }
        Connection connection = requireConnection(request.getConnectionId(), userId);
        requireOpen(connection);
        requirePending(request);

        return dissolve(connection, request, String.valueOf(userId), false);
    }

    /** Either party may read the state of the request; only they ever see it. */
    @Transactional(readOnly = true)
    public Map<String, Object> getRequest(Long userId, Long requestId) {
        DivorceRequest request = requireRequest(requestId);
        requireParticipant(request, userId);
        Connection connection = connectionRepository.findById(request.getConnectionId())
                .orElseThrow(() -> new ApiException("Connection not found", HttpStatus.NOT_FOUND));
        return toResponse(request, connection, userId);
    }

    /**
     * What the chat UI needs on open: the latest request on this connection
     * (whatever its status, so a just-cancelled one can be explained) plus the
     * connection's own dissolution record.
     */
    @Transactional(readOnly = true)
    public Map<String, Object> state(Long userId, Long connectionId) {
        Connection connection = requireConnection(connectionId, userId);
        DivorceRequest latest = divorceRequestRepository
                .findTopByConnectionIdOrderByCreatedAtDesc(connectionId)
                .orElse(null);

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("connectionId", connectionId);
        out.put("connectionActive", connection.isActive());
        out.put("status", connection.getStatus());
        out.put("dissolvedBy", connection.getDissolvedBy());
        out.put("dissolvedAt", connection.getDissolvedAt() == null ? null : connection.getDissolvedAt().toString());
        out.put("deadlineDays", deadlineDays);
        out.put("request", latest == null ? null : toResponse(latest, connection, userId));
        return out;
    }

    /**
     * The sweep: every request whose deadline has passed is accepted on the
     * respondent's behalf and its connection dissolved exactly as an explicit
     * accept would.
     *
     * <p>Returns the number of connections actually ended, so the scheduler can
     * log only when something consequential happened.
     */
    @Transactional
    public int autoAcceptExpired() {
        LocalDateTime now = LocalDateTime.now();
        List<DivorceRequest> due = divorceRequestRepository
                .findByStatusAndDeadlineAtBeforeOrderByDeadlineAtAsc(DivorceRequestStatus.PENDING, now);
        int dissolved = 0;

        for (DivorceRequest scheduled : due) {
            // Re-read under a row lock: an explicit accept or a cancel may have
            // resolved this request (and possibly the connection) since the sweep
            // listed it. Locking here makes the scheduler observe that outcome
            // and skip instead of dissolving a second time.
            DivorceRequest request = divorceRequestRepository.findByIdForUpdate(scheduled.getId())
                    .orElse(null);
            if (request == null || !request.isPending()) {
                continue;
            }
            Connection connection = connectionRepository.findById(request.getConnectionId()).orElse(null);

            if (connection == null) {
                request.setStatus(DivorceRequestStatus.CANCELLED);
                request.setResolvedAt(now);
                divorceRequestRepository.save(request);
                log.warn("[DIVORCE] request {} closed without action: connection {} no longer exists",
                        request.getId(), request.getConnectionId());
                continue;
            }
            if (!connection.isActive()) {
                // Ended by unmatch, block or the mutual close path while this
                // request was open. Nothing left to dissolve, and it would be a
                // lie to record a cause we did not apply.
                request.setStatus(DivorceRequestStatus.CANCELLED);
                request.setResolvedAt(now);
                divorceRequestRepository.save(request);
                log.warn("[DIVORCE] request {} closed as moot: connection {} was already ended elsewhere",
                        request.getId(), connection.getId());
                continue;
            }

            dissolve(connection, request, Connection.SYSTEM_AUTO_ACCEPT, true);
            dissolved++;
            log.info("[DIVORCE] auto-accepted request {} on connection {} (deadline {} passed with no reply) — "
                            + "dissolvedBy={} dissolvedAt={} initiator={} respondent={}",
                    request.getId(), connection.getId(), request.getDeadlineAt(),
                    connection.getDissolvedBy(), connection.getDissolvedAt(),
                    request.getInitiatorUserId(), request.getRespondentUserId());
        }
        return dissolved;
    }

    // ── dissolution (shared by the explicit accept and the scheduler) ────────

    private Map<String, Object> dissolve(Connection connection, DivorceRequest request,
                                         String dissolvedBy, boolean automatic) {
        LocalDateTime now = LocalDateTime.now();

        request.setStatus(automatic ? DivorceRequestStatus.AUTO_ACCEPTED : DivorceRequestStatus.ACCEPTED);
        request.setResolvedAt(now);
        divorceRequestRepository.save(request);

        connection.setActive(false);
        connection.setDissolvedBy(dissolvedBy);
        connection.setDissolvedAt(now);
        connectionRepository.save(connection);

        // Persist an auditable record of the transition. Explicit accepts are
        // attributed to the responding member; scheduler-driven auto-accepts are
        // attributed to the system sentinel so the two are distinguishable.
        auditService.record(
                automatic ? SYSTEM_ACTOR_ID : request.getRespondentUserId(),
                automatic ? "DIVORCE_AUTO_ACCEPTED" : "DIVORCE_ACCEPTED",
                "connection",
                String.valueOf(connection.getId()),
                Map.of("active", true),
                Map.of("active", false, "dissolvedBy", dissolvedBy,
                        "requestId", String.valueOf(request.getId()),
                        "initiatorUserId", String.valueOf(request.getInitiatorUserId()),
                        "respondentUserId", String.valueOf(request.getRespondentUserId())),
                null);

        Long initiatorId = request.getInitiatorUserId();
        Long respondentId = request.getRespondentUserId();
        String initiatorName = displayNameOf(initiatorId);
        String respondentName = displayNameOf(respondentId);

        String title = "Connection ended";
        String toInitiator = automatic
                ? "Your connection with " + respondentName + " ended. The request expired after "
                        + deadlineDays + " days with no reply, so it was accepted automatically."
                : respondentName + " accepted your request to end your connection. You are no longer connected.";
        String toRespondent = automatic
                ? "Your connection with " + initiatorName + " ended. The request expired after "
                        + deadlineDays + " days with no reply, so it was accepted automatically."
                : "You ended your connection with " + initiatorName + ". Your chat history is no longer available.";

        notificationService.createNotification(initiatorId, NotificationType.DIVORCE_COMPLETED,
                title, toInitiator, connection.getId(), NotificationAction.CONNECTIONS);
        notificationService.createNotification(respondentId, NotificationType.DIVORCE_COMPLETED,
                title, toRespondent, connection.getId(), NotificationAction.CONNECTIONS);

        broadcast(connection, Map.of(
                "requestId", request.getId(),
                "status", request.getStatus().name(),
                "actorId", dissolvedBy,
                "dissolvedAt", now.toString()));

        return toResponse(request, connection, null);
    }

    // ── guards ───────────────────────────────────────────────────────────────

    private Connection requireConnection(Long connectionId, Long userId) {
        Connection connection = connectionRepository.findById(connectionId)
                .orElseThrow(() -> new ApiException("Connection not found", HttpStatus.NOT_FOUND));
        if (!connection.getUserAId().equals(userId) && !connection.getUserBId().equals(userId)) {
            throw new ApiException("Not authorized for this connection", HttpStatus.FORBIDDEN);
        }
        return connection;
    }

    /** A dissolved connection takes no further action of any kind. */
    private void requireOpen(Connection connection) {
        if (connection.isDissolved()) {
            throw new ApiException("This connection has already been dissolved", HttpStatus.BAD_REQUEST);
        }
        if (!connection.isActive()) {
            throw new ApiException("This connection is no longer active", HttpStatus.BAD_REQUEST);
        }
    }

    private DivorceRequest requireRequest(Long requestId) {
        return divorceRequestRepository.findById(requestId)
                .orElseThrow(() -> new ApiException("Divorce request not found", HttpStatus.NOT_FOUND));
    }

    /**
     * Row-locked read for a state transition. Held for the rest of the
     * transaction so a concurrent accept/cancel/scheduler sweep cannot act on the
     * same request twice.
     */
    private DivorceRequest requireRequestForUpdate(Long requestId) {
        return divorceRequestRepository.findByIdForUpdate(requestId)
                .orElseThrow(() -> new ApiException("Divorce request not found", HttpStatus.NOT_FOUND));
    }

    private void requireParticipant(DivorceRequest request, Long userId) {
        if (!request.getInitiatorUserId().equals(userId) && !request.getRespondentUserId().equals(userId)) {
            throw new ApiException("Not authorized to act on this request", HttpStatus.FORBIDDEN);
        }
    }

    private void requirePending(DivorceRequest request) {
        if (request.getStatus() != DivorceRequestStatus.PENDING) {
            throw new ApiException("This request has already been resolved", HttpStatus.BAD_REQUEST);
        }
    }

    private Long peerOf(Connection connection, Long userId) {
        return connection.getUserAId().equals(userId) ? connection.getUserBId() : connection.getUserAId();
    }

    private String displayNameOf(Long userId) {
        if (userId == null) {
            return "Someone";
        }
        return userRepository.findById(userId).map(User::getDisplayName).orElse("Someone");
    }

    /** Pushes every transition to both people so neither needs a refresh. */
    private void broadcast(Connection connection, Map<String, Object> extra) {
        Map<String, Object> event = new LinkedHashMap<>(extra);
        event.put("type", "divorce_state");
        event.put("connectionId", connection.getId());
        chatEventService.broadcast(connection.getId(), connection.getUserAId(), connection.getUserBId(), event);
    }

    private Map<String, Object> toResponse(DivorceRequest request, Connection connection, Long viewerId) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", request.getId());
        row.put("connectionId", request.getConnectionId());
        row.put("initiatorUserId", request.getInitiatorUserId());
        row.put("initiatorName", displayNameOf(request.getInitiatorUserId()));
        row.put("respondentUserId", request.getRespondentUserId());
        row.put("respondentName", displayNameOf(request.getRespondentUserId()));
        row.put("status", request.getStatus().name());
        row.put("createdAt", request.getCreatedAt() == null ? null : request.getCreatedAt().toString());
        row.put("deadlineAt", request.getDeadlineAt() == null ? null : request.getDeadlineAt().toString());
        // The wire carries a bare LocalDateTime, which a browser reads as its own
        // local time. The countdown needs the real instant instead, so it does not
        // drift by the viewer's UTC offset.
        row.put("deadlineAtEpochMs", request.getDeadlineAt() == null ? null
                : request.getDeadlineAt().atZone(ZoneId.systemDefault()).toInstant().toEpochMilli());
        row.put("resolvedAt", request.getResolvedAt() == null ? null : request.getResolvedAt().toString());
        row.put("deadlineDays", deadlineDays);
        // Lets the UI render only the buttons the server will actually accept.
        boolean mine = viewerId != null && request.getInitiatorUserId().equals(viewerId);
        row.put("requestedByMe", mine);
        row.put("iAmRespondent", viewerId != null && request.getRespondentUserId().equals(viewerId));
        boolean open = request.getStatus() == DivorceRequestStatus.PENDING
                && connection != null && connection.isActive();
        row.put("canCancel", open && mine);
        row.put("canAccept", open && !mine);
        row.put("connectionActive", connection != null && connection.isActive());
        row.put("connectionStatus", connection == null ? null : connection.getStatus());
        row.put("dissolvedBy", connection == null ? null : connection.getDissolvedBy());
        row.put("dissolvedAt", connection == null || connection.getDissolvedAt() == null
                ? null : connection.getDissolvedAt().toString());
        return row;
    }
}
