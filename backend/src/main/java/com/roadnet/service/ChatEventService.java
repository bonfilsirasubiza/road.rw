package com.roadnet.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArraySet;

@Service
public class ChatEventService {

    private final ObjectMapper objectMapper;
    private final Map<String, SseEmitter> emitters = new ConcurrentHashMap<>();
    private final Map<Long, Set<WebSocketSession>> wsByUser = new ConcurrentHashMap<>();

    public ChatEventService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public SseEmitter subscribe(Long connectionId, Long userId) {
        String key = key(connectionId, userId);
        SseEmitter emitter = new SseEmitter(300_000L);
        emitters.put(key, emitter);
        emitter.onCompletion(() -> emitters.remove(key));
        emitter.onTimeout(() -> emitters.remove(key));
        emitter.onError(e -> emitters.remove(key));
        return emitter;
    }

    public boolean isOnline(Long connectionId, Long userId) {
        if (emitters.containsKey(key(connectionId, userId))) {
            return true;
        }
        Set<WebSocketSession> sessions = wsByUser.get(userId);
        return sessions != null && sessions.stream().anyMatch(WebSocketSession::isOpen);
    }

    public void registerWs(Long userId, WebSocketSession session) {
        wsByUser.computeIfAbsent(userId, k -> new CopyOnWriteArraySet<>()).add(session);
    }

    public void unregisterWs(Long userId, WebSocketSession session) {
        Set<WebSocketSession> sessions = wsByUser.get(userId);
        if (sessions != null) {
            sessions.remove(session);
            if (sessions.isEmpty()) {
                wsByUser.remove(userId);
            }
        }
    }

    public WebSocketSession wsSession(Long userId) {
        Set<WebSocketSession> sessions = wsByUser.get(userId);
        if (sessions == null) {
            return null;
        }
        return sessions.stream().filter(WebSocketSession::isOpen).findFirst().orElse(null);
    }

    public void sendTo(Long connectionId, Long userId, Map<String, Object> event) {
        SseEmitter emitter = emitters.get(key(connectionId, userId));
        if (emitter != null) {
            dispatch(emitter, event);
        }
        sendWs(userId, event);
    }

    public void broadcast(Long connectionId, Long participantA, Long participantB, Map<String, Object> event) {
        sendTo(connectionId, participantA, event);
        sendTo(connectionId, participantB, event);
    }

    public void sendWs(Long userId, Map<String, Object> event) {
        Set<WebSocketSession> sessions = wsByUser.get(userId);
        if (sessions == null || sessions.isEmpty()) {
            return;
        }
        for (WebSocketSession session : sessions) {
            if (session == null || !session.isOpen()) {
                wsByUser.remove(userId, session);
                sessions.remove(session);
                continue;
            }
            try {
                synchronized (session) {
                    session.sendMessage(new org.springframework.web.socket.TextMessage(objectMapper.writeValueAsString(event)));
                }
            } catch (IOException | IllegalStateException ex) {
                wsByUser.remove(userId, session);
                sessions.remove(session);
            }
        }
        if (sessions.isEmpty()) {
            wsByUser.remove(userId);
        }
    }

    private void dispatch(SseEmitter emitter, Map<String, Object> event) {
        try {
            emitter.send(SseEmitter.event().data(objectMapper.writeValueAsString(event)));
        } catch (IOException | IllegalStateException ex) {
            emitter.complete();
        }
    }

    private String key(Long connectionId, Long userId) {
        return connectionId + ":" + userId;
    }
}