package com.roadnet.service;

import com.roadnet.model.Connection;
import com.roadnet.model.User;
import com.roadnet.model.enums.ConnectionType;
import com.roadnet.repository.ConnectionRepository;
import com.roadnet.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.util.Comparator;
import java.util.List;

@Service
public class ConnectionService {

    private final ConnectionRepository connectionRepository;
    private final UserRepository userRepository;

    public ConnectionService(ConnectionRepository connectionRepository, UserRepository userRepository) {
        this.connectionRepository = connectionRepository;
        this.userRepository = userRepository;
    }

    /**
     * The member's single active match, if any. Friendships are excluded — a
     * member may be friends with many people but is matched with at most one.
     */
    public Connection getActiveConnection(Long userId) {
        return getActiveConnections(userId).stream()
                .filter(Connection::isMatch)
                .findFirst()
                .orElse(null);
    }

    /**
     * Every active conversation the member takes part in — both matches and
     * friendships, newest first. This backs the chat list.
     */
    public List<Connection> getActiveConnections(Long userId) {
        return connectionRepository.findActiveByUserOrderByCreatedAtDesc(userId);
    }

    public List<Connection> getActiveFriendConnections(Long userId) {
        return getActiveConnections(userId).stream()
                .filter(Connection::isFriend)
                .toList();
    }

    public User getOtherUser(Connection connection, Long currentUserId) {
        Long otherId = connection.getUserAId().equals(currentUserId)
                ? connection.getUserBId() : connection.getUserAId();
        return userRepository.findById(otherId).orElse(null);
    }

    /**
     * Whether the member already has their one match. This is the "one partner
     * at a time" rule and applies to MATCH connections only; friendships never
     * block a member from being introduced to someone new.
     */
    public boolean hasActiveConnection(Long userId) {
        return connectionRepository.existsActiveMatchForUser(userId);
    }

    public Connection getActiveConnectionBetween(Long userId1, Long userId2) {
        return connectionRepository.findByUserAIdOrUserBId(userId1, userId1).stream()
                .filter(Connection::isActive)
                .filter(c -> (c.getUserAId().equals(userId1) && c.getUserBId().equals(userId2))
                        || (c.getUserAId().equals(userId2) && c.getUserBId().equals(userId1)))
                .min(Comparator.comparing(Connection::getCreatedAt))
                .orElse(null);
    }

    /** True when the two members share any live conversation (match or friend). */
    public boolean hasActiveConnectionBetween(Long userId1, Long userId2) {
        return connectionRepository.existsActiveConnectionBetween(userId1, userId2);
    }
}
