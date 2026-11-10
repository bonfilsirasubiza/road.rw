package com.roadnet.websocket;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.roadnet.controller.ChatController;
import com.roadnet.exception.ApiException;
import com.roadnet.model.Connection;
import com.roadnet.model.User;
import com.roadnet.repository.ConnectionRepository;
import com.roadnet.security.JwtService;
import com.roadnet.security.SecurityUser;
import com.roadnet.service.ChatEntitlementService;
import com.roadnet.service.ChatEventService;
import com.roadnet.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.util.LinkedHashMap;
import java.util.Map;

@Component
public class ChatWebSocketHandler extends TextWebSocketHandler {

    private final ChatController chatController;
    private final ChatEventService chatEventService;
    private final ConnectionRepository connectionRepository;
    private final JwtService jwtService;
    private final UserService userService;
    private final ObjectMapper objectMapper;
    private final ChatEntitlementService chatEntitlementService;

    public ChatWebSocketHandler(ChatController chatController,
                                ChatEventService chatEventService,
                                ConnectionRepository connectionRepository,
                                JwtService jwtService,
                                UserService userService,
                                ObjectMapper objectMapper,
                                ChatEntitlementService chatEntitlementService) {
        this.chatController = chatController;
        this.chatEventService = chatEventService;
        this.connectionRepository = connectionRepository;
        this.jwtService = jwtService;
        this.userService = userService;
        this.objectMapper = objectMapper;
        this.chatEntitlementService = chatEntitlementService;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) {
        User user = authenticate(session);
        if (user == null) {
            try {
                session.close(CloseStatus.POLICY_VIOLATION.withReason("Unauthorized"));
            } catch (Exception ignored) {
            }
            return;
        }
        session.getAttributes().put("userId", user.getId());
        session.getAttributes().put("userName", user.getDisplayName());
        chatEventService.registerWs(user.getId(), session);

        send(session, Map.of(
                "type", "connected",
                "userId", user.getId(),
                "online", true));

        notifyPresence(user.getId(), true);
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage textMessage) {
        Object userIdAttr = session.getAttributes().get("userId");
        if (userIdAttr == null) {
            return;
        }
        final Long userId = ((Number) userIdAttr).longValue();
        final String userName = (String) session.getAttributes().getOrDefault("userName", "");

        Map<String, Object> payload;
        try {
            payload = objectMapper.readValue(textMessage.getPayload(), Map.class);
        } catch (Exception ex) {
            return;
        }
        String type = payload.get("type") == null ? "" : payload.get("type").toString();

        try {
            switch (type) {
                case "message" -> handleMessage(userId, payload);
                case "typing" -> withUserContext(userId, () -> {
                    Map<String, String> body = Map.of("typing",
                            String.valueOf(Boolean.TRUE.equals(payload.get("typing"))));
                    chatController.typing(toLong(payload.get("connectionId")), body);
                    return null;
                });
                case "recording" -> withUserContext(userId, () -> {
                    Map<String, String> body = Map.of("recording",
                            String.valueOf(Boolean.TRUE.equals(payload.get("recording"))));
                    chatController.recording(toLong(payload.get("connectionId")), body);
                    return null;
                });
                case "read" -> chatController.markRead(toLong(payload.get("connectionId")));
                case "call_offer", "call_answer", "call_ice", "call_cancel", "call_end", "call_reject" ->
                        relayCall(userId, userName, payload);
                case "ping" -> send(session, Map.of("type", "pong"));
                default -> { }
            }
        } catch (Exception ex) {
            // A message sent over the socket is acknowledged by id once it is
            // stored, and the sender renders an optimistic bubble until then.
            // Swallowing the failure leaves that bubble pending forever, so plan
            // limits (the 10 free messages) have to come back as an error frame.
            Long connectionId = toLong(payload.get("connectionId"));
            String reason = ex instanceof ApiException api
                    ? api.getMessage()
                    : "Message could not be sent.";
            chatEventService.sendWs(userId, Map.of(
                    "type", "message_error",
                    "connectionId", connectionId == null ? "" : connectionId,
                    "reason", reason,
                    "upgradeRequired", ex instanceof ApiException
                            && ((ApiException) ex).getStatus() == HttpStatus.FORBIDDEN));
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        Object userIdAttr = session.getAttributes().get("userId");
        if (userIdAttr != null) {
            Long userId = ((Number) userIdAttr).longValue();
            chatEventService.unregisterWs(userId, session);
            notifyPresence(userId, false);
        }
    }

    @Override
    public void handleTransportError(WebSocketSession session, Throwable exception) {
        afterConnectionClosed(session, CloseStatus.SERVER_ERROR);
    }

    private void handleMessage(Long userId, Map<String, Object> payload) {
        Long connectionId = toLong(payload.get("connectionId"));
        String content = payload.get("content") == null ? "" : payload.get("content").toString();
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("content", content);
        if (payload.get("replyToMessageId") != null) {
            body.put("replyToMessageId", payload.get("replyToMessageId"));
        }
        Map<String, Object> sent = withUserContext(userId,
                () -> chatController.sendMessage(connectionId, body));
        if (payload.get("tempId") != null) {
            chatEventService.sendWs(userId, Map.of(
                    "type", "message_ack",
                    "tempId", payload.get("tempId"),
                    "message", sent));
        }
    }

    /**
     * Relays WebRTC signalling between the two people on a thread.
     *
     * <p>Calls are a paid feature, so the relay refuses to forward a call for a
     * FREE member. The client hides the call buttons, but the check has to live
     * here as well — the socket is a public entry point, and hiding a control
     * is not enforcement.
     */
    private void relayCall(Long userId, String userName, Map<String, Object> payload) {
        Long connectionId = toLong(payload.get("connectionId"));
        Connection conn = connectionRepository.findById(connectionId).orElse(null);
        if (conn == null || !conn.isActive()) {
            return;
        }
        boolean participant = conn.getUserAId().equals(userId) || conn.getUserBId().equals(userId);
        if (!participant) {
            return;
        }

        User caller = userService.loadUserById(userId);
        if (caller != null && !chatEntitlementService.hasPaidAccess(caller)) {
            boolean isCallSetup = "call_offer".equals(payload.get("type"));
            chatEventService.sendWs(userId, Map.of(
                    "type", "call_rejected",
                    "connectionId", connectionId,
                    "reason", ChatEntitlementService.UPGRADE_MESSAGE,
                    "upgradeRequired", true,
                    "wasOffer", isCallSetup));
            return;
        }

        Long peer = conn.getUserAId().equals(userId) ? conn.getUserBId() : conn.getUserAId();

        Map<String, Object> event = new LinkedHashMap<>();
        event.put("type", payload.get("type"));
        event.put("connectionId", connectionId);
        event.put("from", Map.of("userId", userId, "name", userName));
        for (String field : new String[]{"sdp", "candidate", "video", "callId"}) {
            if (payload.get(field) != null) {
                event.put(field, payload.get(field));
            }
        }
        chatEventService.sendWs(peer, event);
    }

    private void notifyPresence(Long userId, boolean online) {
        var user = userService.loadUserById(userId);
        for (Connection conn : connectionRepository.findByUserAIdOrUserBId(userId, userId)) {
            if (!conn.isActive()) {
                continue;
            }
            Long peer = conn.getUserAId().equals(userId) ? conn.getUserBId() : conn.getUserAId();
            Map<String, Object> body = new LinkedHashMap<>();
            body.put("type", "presence");
            body.put("connectionId", conn.getId());
            body.put("userId", userId);
            body.put("name", user != null ? user.getDisplayName() : "");
            body.put("online", online);
            chatEventService.sendTo(conn.getId(), peer, body);
            if (!online) {
                chatEventService.sendTo(conn.getId(), peer, Map.of(
                        "type", "typing", "connectionId", conn.getId(), "userId", userId, "typing", false));
                chatEventService.sendTo(conn.getId(), peer, Map.of(
                        "type", "recording", "connectionId", conn.getId(), "userId", userId, "recording", false));
            }
        }
    }

    private User authenticate(WebSocketSession session) {
        String token = null;
        String query = session.getUri() == null ? "" : session.getUri().getQuery();
        if (query != null) {
            for (String part : query.split("&")) {
                if (part.startsWith("token=")) {
                    token = part.substring(6);
                    break;
                }
            }
        }
        if (token == null || token.isBlank()) {
            return null;
        }
        try {
            String email = jwtService.extractEmail(token);
            if (email == null || !jwtService.isTokenValid(token, email)) {
                return null;
            }
            SecurityUser securityUser = (SecurityUser) userService.loadUserByEmail(email);
            User user = securityUser.getUser();
            int tokenVersion = jwtService.extractTokenVersion(token);
            // Same predicate the HTTP filter enforces. This transport bypasses
            // the filter chain entirely, so it must not carry its own weaker
            // rule: checking only DELETED let a SUSPENDED or BANNED account
            // hold an open chat socket and keep sending frames after REST had
            // already refused it with a 401.
            if (!SecurityUser.isAccessAllowed(user.getStatus()) || tokenVersion != user.getTokenVersion()) {
                return null;
            }
            return user;
        } catch (Exception ex) {
            return null;
        }
    }

    private <T> T withUserContext(Long userId, java.util.function.Supplier<T> supplier) {
        User user = userService.loadUserById(userId);
        if (user == null) {
            return null;
        }
        SecurityUser principal = new SecurityUser(user);
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities()));
        try {
            return supplier.get();
        } finally {
            SecurityContextHolder.clearContext();
        }
    }

    private Long toLong(Object value) {
        if (value == null) {
            return null;
        }
        try {
            return Long.valueOf(value.toString());
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private void send(WebSocketSession session, Map<String, Object> event) {
        try {
            synchronized (session) {
                session.sendMessage(new TextMessage(objectMapper.writeValueAsString(event)));
            }
        } catch (Exception ignored) {
        }
    }
}