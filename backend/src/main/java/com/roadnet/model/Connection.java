package com.roadnet.model;

import com.roadnet.model.enums.ConnectionType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "connections")
public class Connection {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 30)
    private String connectionCode;

    @Column(nullable = false)
    private Long userAId;

    @Column(nullable = false)
    private Long userBId;

    @Column(nullable = false)
    private boolean active = true;

    /**
     * Who ended this connection, when it was ended through the divorce flow.
     *
     * <p>Either the responding member's user id as a decimal string, or
     * {@link #SYSTEM_AUTO_ACCEPT} when the deadline passed with no answer. Null
     * for connections ended by the safety paths (unmatch, block), which predate
     * this column and never recorded a cause.
     */
    @Column(length = 32)
    private String dissolvedBy;

    @Column
    private LocalDateTime dissolvedAt;

    /** Written into {@link #dissolvedBy} when the scheduler ends a connection. */
    public static final String SYSTEM_AUTO_ACCEPT = "SYSTEM_AUTO_ACCEPT";

    /**
     * MATCH (one per member, from an accepted introduction) or FRIEND (many per
     * member, from the "Add New Friends" flow). Defaults to MATCH so every
     * pre-existing connection keeps its original semantics.
     */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ConnectionType connectionType = ConnectionType.MATCH;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public Connection() {
    }

    public Connection(Long userAId, Long userBId) {
        this(userAId, userBId, ConnectionType.MATCH);
    }

    public Connection(Long userAId, Long userBId, ConnectionType connectionType) {
        this.userAId = userAId;
        this.userBId = userBId;
        this.connectionType = connectionType == null ? ConnectionType.MATCH : connectionType;
        this.connectionCode = generateCode();
    }

    public static String generateCode() {
        int year = LocalDateTime.now().getYear();
        String hex = UUID.randomUUID().toString().replace("-", "").substring(0, 4).toUpperCase();
        return "RD-" + year + "-" + hex;
    }

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (connectionCode == null || connectionCode.isBlank()) {
            connectionCode = generateCode();
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getConnectionCode() {
        return connectionCode;
    }

    public void setConnectionCode(String connectionCode) {
        this.connectionCode = connectionCode;
    }

    public Long getUserAId() {
        return userAId;
    }

    public void setUserAId(Long userAId) {
        this.userAId = userAId;
    }

    public Long getUserBId() {
        return userBId;
    }

    public void setUserBId(Long userBId) {
        this.userBId = userBId;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    /**
     * Ended through the divorce flow (as opposed to unmatch/block, which only
     * flip {@code active}). A connection is never re-opened once dissolved.
     */
    public boolean isDissolved() {
        return dissolvedAt != null;
    }

    /**
     * The wire-facing lifecycle value: {@code DISSOLVED} once a divorce ended it,
     * {@code ACTIVE} while it is open, otherwise {@code CLOSED} (ended by the
     * safety paths, which keep no cause).
     */
    public String getStatus() {
        if (dissolvedAt != null) {
            return "DISSOLVED";
        }
        return active ? "ACTIVE" : "CLOSED";
    }

    public String getDissolvedBy() {
        return dissolvedBy;
    }

    public void setDissolvedBy(String dissolvedBy) {
        this.dissolvedBy = dissolvedBy;
    }

    public LocalDateTime getDissolvedAt() {
        return dissolvedAt;
    }

    public void setDissolvedAt(LocalDateTime dissolvedAt) {
        this.dissolvedAt = dissolvedAt;
    }

    public ConnectionType getConnectionType() {
        return connectionType;
    }

    public void setConnectionType(ConnectionType connectionType) {
        this.connectionType = connectionType;
    }

    /**
     * A null type is treated as MATCH so rows written before the column existed
     * (or with a null value) keep the original one-partner semantics.
     */
    public boolean isMatch() {
        return connectionType == null || connectionType == ConnectionType.MATCH;
    }

    public boolean isFriend() {
        return connectionType == ConnectionType.FRIEND;
    }
}
