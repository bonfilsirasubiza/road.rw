package com.roadnet.controller;

import com.roadnet.model.Connection;
import com.roadnet.model.User;
import com.roadnet.dto.UserResponse;
import com.roadnet.repository.MessageRepository;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.ConnectionService;
import com.roadnet.service.UserMapper;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/connection")
public class ConnectionController {

    private final ConnectionService connectionService;
    private final UserMapper userMapper;
    private final MessageRepository messageRepository;

    public ConnectionController(ConnectionService connectionService, UserMapper userMapper,
                                MessageRepository messageRepository) {
        this.connectionService = connectionService;
        this.userMapper = userMapper;
        this.messageRepository = messageRepository;
    }

    @GetMapping
    public Map<String, Object> getConnection() {
        Long userId = CurrentUser.get().getId();
        List<Connection> active = connectionService.getActiveConnections(userId);

        Map<String, Object> result = new HashMap<>();
        List<Map<String, Object>> connections = new ArrayList<>();
        for (Connection connection : active) {
            User other = connectionService.getOtherUser(connection, userId);
            Map<String, Object> connectionInfo = new HashMap<>();
            connectionInfo.put("connectionId", connection.getId());
            connectionInfo.put("connectionCode", connection.getConnectionCode());
            connectionInfo.put("createdAt", connection.getCreatedAt());
            com.roadnet.dto.UserResponse otherResponse = other != null ? userMapper.toResponse(other) : null;
            if (other != null && other.shouldHidePhotos()) {
                otherResponse.setProfileImage(null);
                otherResponse.setBackgroundImage(null);
            }
            connectionInfo.put("otherUser", otherResponse);
            connections.add(connectionInfo);
        }
        result.put("connection", connections.isEmpty() ? null : connections.get(0));
        result.put("connections", connections);
        return result;
    }

    @GetMapping("/unread-count")
    public Map<String, Long> unreadCount() {
        return Map.of("count", messageRepository.countByReceiverIdAndReadFalse(CurrentUser.get().getId()));
    }
}
