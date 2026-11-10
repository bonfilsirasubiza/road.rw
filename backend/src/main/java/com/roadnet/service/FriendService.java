package com.roadnet.service;

import com.roadnet.dto.IntroductionResponse;
import com.roadnet.exception.ApiException;
import com.roadnet.model.Connection;
import com.roadnet.model.FriendRequest;
import com.roadnet.model.IntroductionRequest;
import com.roadnet.model.User;
import com.roadnet.model.UserBlock;
import com.roadnet.model.enums.ConnectionType;
import com.roadnet.model.enums.NotificationType;
import com.roadnet.model.enums.RequestStatus;
import com.roadnet.repository.ConnectionRepository;
import com.roadnet.repository.FriendRequestRepository;
import com.roadnet.repository.IntroductionRequestRepository;
import com.roadnet.repository.UserBlockRepository;
import com.roadnet.repository.UserRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

/**
 * The "Add New Friends" subsystem.
 *
 * <p>A friend request is a direct request to start a conversation with someone
 * the member already knows. Unlike an introduction (mediated through Discover)
 * it is not limited by the one-partner-at-a-time rule: accepting a friend
 * request creates a {@link ConnectionType#FRIEND} connection, and a member may
 * have many of those alongside their single match.
 *
 * <p>The pending state is explicitly modelled rather than implied, because the
 * UI has to be able to say "waiting for that person to confirm" for as long as
 * the request is open.
 */
@Service
public class FriendService {

    /** Unanswered friend requests are dropped after the same window as introductions. */
    public static final int EXPIRY_DAYS = IntroductionRequest.EXPIRY_DAYS;

    private final FriendRequestRepository friendRequestRepository;
    private final IntroductionRequestRepository introductionRequestRepository;
    private final ConnectionRepository connectionRepository;
    private final ConnectionService connectionService;
    private final UserRepository userRepository;
    private final UserBlockRepository userBlockRepository;
    private final NotificationService notificationService;
    private final RequestExpiryService requestExpiryService;
    private final AccessFormulaService accessFormulaService;

    public FriendService(FriendRequestRepository friendRequestRepository,
                         IntroductionRequestRepository introductionRequestRepository,
                         ConnectionRepository connectionRepository,
                         ConnectionService connectionService,
                         UserRepository userRepository,
                         UserBlockRepository userBlockRepository,
                         NotificationService notificationService,
                         RequestExpiryService requestExpiryService,
                         AccessFormulaService accessFormulaService) {
        this.friendRequestRepository = friendRequestRepository;
        this.introductionRequestRepository = introductionRequestRepository;
        this.connectionRepository = connectionRepository;
        this.connectionService = connectionService;
        this.userRepository = userRepository;
        this.userBlockRepository = userBlockRepository;
        this.notificationService = notificationService;
        this.requestExpiryService = requestExpiryService;
        this.accessFormulaService = accessFormulaService;
    }

    // ---- Requests --------------------------------------------------------

    @Transactional
    public IntroductionResponse sendFriendRequest(Long senderId, Long recipientId, String message) {
        if (senderId.equals(recipientId)) {
            throw new ApiException("You cannot add yourself as a friend", HttpStatus.BAD_REQUEST);
        }

        User sender = userRepository.findById(senderId)
                .orElseThrow(() -> new ApiException("Sender not found", HttpStatus.NOT_FOUND));
        User recipient = userRepository.findById(recipientId)
                .orElseThrow(() -> new ApiException("That person could not be found", HttpStatus.NOT_FOUND));

        if (!recipient.isProfileCompleted()) {
            throw new ApiException("This person's profile is not complete yet", HttpStatus.BAD_REQUEST);
        }

        if (userBlockRepository.existsByBlockerIdAndBlockedId(senderId, recipientId)
                || userBlockRepository.existsByBlockerIdAndBlockedId(recipientId, senderId)) {
            throw new ApiException("You can no longer add this person", HttpStatus.FORBIDDEN);
        }

        if (connectionService.hasActiveConnectionBetween(senderId, recipientId)) {
            throw new ApiException("You are already chatting with this person", HttpStatus.CONFLICT);
        }

        Optional<FriendRequest> outgoing = friendRequestRepository
                .findFirstBySenderIdAndRecipientIdAndStatus(senderId, recipientId, RequestStatus.PENDING);
        if (outgoing.isPresent()) {
            // Idempotent: re-sending from the modal should not create duplicates.
            return toResponse(outgoing.get());
        }
        Optional<FriendRequest> incoming = friendRequestRepository
                .findFirstByRecipientIdAndSenderIdAndStatus(recipientId, senderId, RequestStatus.PENDING);
        if (incoming.isPresent()) {
            throw new ApiException("This person has already asked to chat with you — accept their request",
                    HttpStatus.CONFLICT);
        }

        // Nothing pending in either direction. There may still be a CLOSED
        // request for this pair — declined, cancelled by the sender, or retired
        // by the expiry sweep. The database allows exactly one row per
        // (sender, recipient), so inserting here would violate
        // uk_friend_request_pair and surface as a 500, breaking the "send a new
        // one if you are still interested" the expiry message promises. Reopen
        // the existing row instead.
        Optional<FriendRequest> prior = friendRequestRepository
                .findFirstBySenderIdAndRecipientIdOrderByCreatedAtDesc(senderId, recipientId);
        FriendRequest saved;
        if (prior.isPresent()) {
            FriendRequest request = prior.get();
            if (request.getStatus() == RequestStatus.ACCEPTED) {
                throw new ApiException("You are already chatting with this person", HttpStatus.CONFLICT);
            }
            request.reopen(message, LocalDateTime.now().plusDays(EXPIRY_DAYS));
            saved = friendRequestRepository.save(request);
        } else {
            saved = friendRequestRepository.save(new FriendRequest(
                    senderId, recipientId, message, LocalDateTime.now().plusDays(EXPIRY_DAYS)));
        }

        notificationService.createNotification(
                recipientId,
                NotificationType.FRIEND_REQUEST_RECEIVED,
                "New friend request",
                sender.getDisplayName() + " would like to chat with you.",
                saved.getId(),
                NotificationAction.introduction(saved.getId()));

        return toResponse(saved);
    }

    @Transactional
    public IntroductionResponse acceptFriendRequest(Long userId, Long requestId) {
        FriendRequest request = loadForParticipant(requestId, userId);

        if (!request.getRecipientId().equals(userId)) {
            throw new ApiException("Only the person receiving the request can accept it", HttpStatus.FORBIDDEN);
        }
        if (request.getStatus() != RequestStatus.PENDING) {
            throw new ApiException("This request is no longer pending", HttpStatus.BAD_REQUEST);
        }
        if (request.isExpired(LocalDateTime.now())) {
            throw new ApiException("This request has expired. Send a new one if you are still interested.",
                    HttpStatus.BAD_REQUEST);
        }

        if (connectionService.hasActiveConnectionBetween(userId, request.getSenderId())) {
            throw new ApiException("You are already chatting with this person", HttpStatus.CONFLICT);
        }

        request.setStatus(RequestStatus.ACCEPTED);
        request.setRespondedAt(LocalDateTime.now());

        // A friendship is a FRIEND connection: it opens a chat thread but does not
        // consume the member's single match slot.
        Connection connection = new Connection(request.getSenderId(), userId, ConnectionType.FRIEND);
        connectionRepository.save(connection);

        request.setConnectionId(connection.getId());
        friendRequestRepository.save(request);

        User sender = userRepository.findById(request.getSenderId()).orElse(null);
        String senderName = sender != null ? sender.getDisplayName() : "Someone";
        String recipientName = userRepository.findById(userId).map(User::getDisplayName).orElse("Someone");

        notificationService.createNotification(
                request.getSenderId(),
                NotificationType.FRIEND_REQUEST_ACCEPTED,
                "Friend request accepted",
                recipientName + " accepted your request. You can now chat.",
                connection.getId(),
                NotificationAction.chat(connection.getId()));

        notificationService.createNotification(
                userId,
                NotificationType.CONNECTION_CREATED,
                "New friend",
                "You are now friends with " + senderName + ".",
                connection.getId(),
                NotificationAction.chat(connection.getId()));

        return toResponse(request);
    }

    @Transactional
    public IntroductionResponse declineFriendRequest(Long userId, Long requestId) {
        FriendRequest request = loadForParticipant(requestId, userId);
        if (!request.getRecipientId().equals(userId)) {
            throw new ApiException("Only the person receiving the request can decline it", HttpStatus.FORBIDDEN);
        }
        if (request.getStatus() != RequestStatus.PENDING) {
            throw new ApiException("This request is no longer pending", HttpStatus.BAD_REQUEST);
        }
        request.setStatus(RequestStatus.DECLINED);
        request.setRespondedAt(LocalDateTime.now());
        friendRequestRepository.save(request);

        notificationService.createNotification(
                request.getSenderId(),
                NotificationType.FRIEND_REQUEST_DECLINED,
                "Friend request declined",
                "Your friend request was declined.",
                request.getId());

        return toResponse(request);
    }

    @Transactional
    public IntroductionResponse cancelFriendRequest(Long userId, Long requestId) {
        FriendRequest request = loadForParticipant(requestId, userId);
        if (!request.getSenderId().equals(userId)) {
            throw new ApiException("Only the sender can cancel this request", HttpStatus.FORBIDDEN);
        }
        if (request.getStatus() != RequestStatus.PENDING) {
            throw new ApiException("This request is no longer pending", HttpStatus.BAD_REQUEST);
        }
        request.setStatus(RequestStatus.CANCELLED);
        request.setRespondedAt(LocalDateTime.now());
        friendRequestRepository.save(request);

        notificationService.createNotification(
                request.getRecipientId(),
                NotificationType.FRIEND_REQUEST_CANCELLED,
                "Friend request cancelled",
                "A friend request was cancelled by the sender.",
                request.getId());

        return toResponse(request);
    }

    /**
     * Everything the member has sent, newest first — including the request that
     * is still awaiting a response, because that is the one they may want to
     * cancel. {@code requestExpiryService.sweep()} has already retired stale
     * pending requests, so every PENDING row left here is genuinely actionable.
     */
    public List<IntroductionResponse> getSentFriendRequests(Long userId) {
        requestExpiryService.sweep();
        return friendRequestRepository.findBySenderIdOrderByCreatedAtDesc(userId).stream()
                .map(this::toResponse)
                .toList();
    }

    /**
     * Everything sent to the member, newest first. Pending requests are kept
     * (not filtered out) so the inbox surfaces exactly what still needs a
     * response; swept-but-unanswered requests arrive here as EXPIRED.
     */
    public List<IntroductionResponse> getReceivedFriendRequests(Long userId) {
        requestExpiryService.sweep();
        return friendRequestRepository.findByRecipientIdOrderByCreatedAtDesc(userId).stream()
                .map(this::toResponse)
                .toList();
    }

    /**
     * The live state of the friend feature for the current member: their
     * confirmed friends (with a blue tick once they are your match), everyone
     * they can still add, and the requests awaiting a response.
     */
    @Transactional
    public Map<String, Object> getFriendsOverview(Long userId) {
        // Sweep first so the modal never offers someone whose request already
        // expired, then build the projection in the same write transaction.
        requestExpiryService.sweep();
        return buildOverview(userId);
    }

    private Map<String, Object> buildOverview(Long userId) {
        User me = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));

        Set<Long> blocked = new LinkedHashSet<>();
        for (UserBlock block : userBlockRepository.findByBlockerIdOrBlockedId(userId, userId)) {
            blocked.add(block.getBlockerId());
            blocked.add(block.getBlockedId());
        }
        blocked.remove(userId);

        // Confirmed friends = everyone with a live FRIEND connection. The match
        // (if any) is tracked separately because it carries the blue tick.
        Set<Long> friendIds = new LinkedHashSet<>();
        List<Connection> activeConnections = connectionService.getActiveConnections(userId);
        for (Connection connection : activeConnections) {
            if (!connection.isMatch()) {
                friendIds.add(connection.getUserAId().equals(userId)
                        ? connection.getUserBId() : connection.getUserAId());
            }
        }
        final Long matchId = activeConnections.stream()
                .filter(Connection::isMatch)
                .map(c -> c.getUserAId().equals(userId) ? c.getUserBId() : c.getUserAId())
                .findFirst()
                .orElse(null);

        // Keyed by the other person so each row can carry the request id the
        // client needs to accept, decline or cancel without a second lookup.
        Map<Long, Long> pendingSent = new LinkedHashMap<>();
        Map<Long, Long> pendingReceived = new LinkedHashMap<>();
        for (FriendRequest request : friendRequestRepository.findPendingForUser(userId)) {
            if (request.getSenderId().equals(userId)) {
                pendingSent.put(request.getRecipientId(), request.getId());
            } else {
                pendingReceived.put(request.getSenderId(), request.getId());
            }
        }

        // Members introduced to this member but not yet connected — these are the
        // people worth offering in the "Add New Friends" list.
        Set<Long> introducedIds = new LinkedHashSet<>();
        for (IntroductionRequest request : introductionRequestRepository.findByRecipientId(userId)) {
            if (request.getStatus() == RequestStatus.ACCEPTED) {
                continue;
            }
            introducedIds.add(request.getSenderId());
        }
        for (IntroductionRequest request : introductionRequestRepository.findBySenderId(userId)) {
            if (request.getStatus() == RequestStatus.ACCEPTED) {
                continue;
            }
            introducedIds.add(request.getRecipientId());
        }

        List<Map<String, Object>> friends = new ArrayList<>();
        List<Map<String, Object>> available = new ArrayList<>();
        List<Map<String, Object>> incoming = new ArrayList<>();
        List<Map<String, Object>> outgoing = new ArrayList<>();

        for (Long friendId : friendIds) {
            userRepository.findById(friendId).ifPresent(user ->
                    friends.add(personRow(user, "FRIEND",
                            matchId != null && matchId.equals(friendId), null)));
        }

        for (Long otherId : introducedIds) {
            if (friendIds.contains(otherId) || blocked.contains(otherId) || otherId.equals(matchId)) {
                continue;
            }
            userRepository.findById(otherId).ifPresent(user -> {
                if (!user.isProfileCompleted()) {
                    return;
                }
                if (pendingSent.containsKey(otherId)) {
                    outgoing.add(personRow(user, "PENDING_SENT", false, pendingSent.get(otherId)));
                } else if (pendingReceived.containsKey(otherId)) {
                    Map<String, Object> row = personRow(user, "PENDING_RECEIVED", false, pendingReceived.get(otherId));
                    incoming.add(row);
                } else {
                    available.add(personRow(user, "NONE", false, null));
                }
            });
        }

        List<IntroductionResponse> sentRequests = friendRequestRepository.findBySenderIdOrderByCreatedAtDesc(userId).stream()
                .map(this::toResponse)
                .toList();
        List<IntroductionResponse> receivedRequests = friendRequestRepository.findByRecipientIdOrderByCreatedAtDesc(userId).stream()
                .map(this::toResponse)
                .toList();

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("friends", friends);
        result.put("available", available);
        result.put("incoming", incoming);
        result.put("outgoing", outgoing);
        result.put("pendingIncoming", receivedRequests.stream()
                .filter(r -> "PENDING".equals(r.getStatus()))
                .toList());
        result.put("pendingOutgoing", sentRequests.stream()
                .filter(r -> "PENDING".equals(r.getStatus()))
                .toList());
        result.put("history", java.util.stream.Stream.concat(
                        receivedRequests.stream().filter(r -> !"PENDING".equals(r.getStatus())),
                        sentRequests.stream().filter(r -> !"PENDING".equals(r.getStatus())))
                .sorted((a, b) -> String.valueOf(b.getCreatedAt()).compareTo(String.valueOf(a.getCreatedAt())))
                .toList());
        result.put("matchId", matchId);
        result.put("displayName", me.getDisplayName());
        return result;
    }

    /**
     * The "Add friends" directory.
     *
     * <p>Lists every member who can be found — completed profile, active account,
     * opted into Discover — rather than only the people this member already has an
     * introduction with. That is what makes the button useful for the stated goal
     * of chatting with many people: there is always somewhere new to add.
     *
     * <p>Each row carries the member's current relationship to that person
     * ({@code FRIEND}, {@code PENDING_SENT}, {@code PENDING_RECEIVED}, {@code MATCH}
     * or {@code NONE}) so the UI can render the right action without a per-row
     * follow-up request. Self, blocked members, existing connections, and people
     * with an open request are filtered out of the list entirely rather than
     * shown as disabled noise.
     */
    @Transactional(readOnly = true)
    public Map<String, Object> getFriendDirectory(Long userId, String query, String city,
                                                  int page, int size) {
        if (!userRepository.existsById(userId)) {
            throw new ApiException("User not found", HttpStatus.NOT_FOUND);
        }

        Set<Long> blocked = new LinkedHashSet<>();
        for (UserBlock block : userBlockRepository.findByBlockerIdOrBlockedId(userId, userId)) {
            blocked.add(block.getBlockerId());
            blocked.add(block.getBlockedId());
        }
        blocked.remove(userId);

        // One connection scan covers friends, match, and already-connected people.
        Set<Long> friendIds = new LinkedHashSet<>();
        Set<Long> connectedIds = new LinkedHashSet<>();
        Long matchId = null;
        for (Connection connection : connectionService.getActiveConnections(userId)) {
            Long otherId = connection.getUserAId().equals(userId)
                    ? connection.getUserBId() : connection.getUserAId();
            connectedIds.add(otherId);
            if (connection.isMatch()) {
                matchId = otherId;
            } else {
                friendIds.add(otherId);
            }
        }

        // Keyed by the *other* person, so a directory row can carry the request id
        // the client needs to accept, decline or cancel without a second lookup.
        Map<Long, Long> pendingSent = new LinkedHashMap<>();
        Map<Long, Long> pendingReceived = new LinkedHashMap<>();
        for (FriendRequest req : friendRequestRepository.findPendingForUser(userId)) {
            if (req.getSenderId().equals(userId)) {
                pendingSent.put(req.getRecipientId(), req.getId());
            } else {
                pendingReceived.put(req.getSenderId(), req.getId());
            }
        }

        String trimmedQuery = query == null || query.isBlank() ? null : query.trim();
        String trimmedCity = city == null || city.isBlank() ? null : city.trim();
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 60);
        // Over-fetch so rows hidden by the exclusion rules above do not leave the
        // last visible page short.
        int fetchSize = Math.min(safeSize * 3, 180);

        List<User> candidates = userRepository.findDiscoverableDirectory(
                trimmedQuery, trimmedCity, PageRequest.of(safePage, fetchSize));

        List<Map<String, Object>> people = new ArrayList<>();
        for (User user : candidates) {
            Long otherId = user.getId();
            if (otherId.equals(userId) || blocked.contains(otherId)) {
                continue;
            }
            String status;
            if (friendIds.contains(otherId)) {
                status = "FRIEND";
            } else if (matchId != null && matchId.equals(otherId)) {
                status = "MATCH";
            } else if (connectedIds.contains(otherId)) {
                // An active connection of some other kind still means "no need to add".
                status = "CONNECTED";
            } else if (pendingSent.containsKey(otherId)) {
                status = "PENDING_SENT";
            } else if (pendingReceived.containsKey(otherId)) {
                status = "PENDING_RECEIVED";
            } else {
                status = "NONE";
            }

            Map<String, Object> row = personRow(user, status, "MATCH".equals(status),
                    "PENDING_SENT".equals(status) ? pendingSent.get(otherId)
                            : "PENDING_RECEIVED".equals(status) ? pendingReceived.get(otherId) : null);
            // A Road-Manager tick is worth surfacing here: the member can see at a
            // glance who they are about to start a conversation with.
            row.put("roadManager", accessFormulaService.isRoadManagerEligible(user));
            people.add(row);

            if (people.size() >= safeSize) {
                break;
            }
        }

        boolean hasMore = candidates.size() == fetchSize;
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("people", people);
        result.put("page", safePage);
        result.put("size", safeSize);
        result.put("hasMore", hasMore);
        result.put("query", trimmedQuery);
        result.put("city", trimmedCity);
        return result;
    }

    private Map<String, Object> personRow(User user, String status, boolean isMatch, Long requestId) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", user.getId());
        row.put("displayName", user.getDisplayName());
        row.put("username", user.getUsername());
        row.put("profileImage", user.shouldHidePhotos() ? null : user.getProfileImage());
        row.put("city", user.getCity());
        row.put("country", user.getCountry() == null ? null : user.getCountry().getName());
        row.put("status", status);
        // Only set while a request is actually pending. The client uses it to
        // accept/decline (incoming) or cancel (outgoing) straight from the row.
        if (requestId != null) {
            row.put("requestId", requestId);
        }
        // Blue tick: this person is the member's confirmed match, which is a
        // different relationship from an ordinary friendship.
        row.put("isMatch", isMatch);
        row.put("verified", user.isVerified());
        return row;
    }

    private FriendRequest loadForParticipant(Long requestId, Long userId) {
        FriendRequest request = friendRequestRepository.findById(requestId)
                .orElseThrow(() -> new ApiException("Friend request not found", HttpStatus.NOT_FOUND));
        boolean participant = request.getSenderId().equals(userId)
                || request.getRecipientId().equals(userId);
        if (!participant) {
            throw new ApiException("Not authorized to act on this friend request", HttpStatus.FORBIDDEN);
        }
        return request;
    }

    private IntroductionResponse toResponse(FriendRequest request) {
        User sender = userRepository.findById(request.getSenderId()).orElse(null);
        User recipient = userRepository.findById(request.getRecipientId()).orElse(null);
        return IntroductionResponse.fromFriendRequest(request, sender, recipient);
    }
}
