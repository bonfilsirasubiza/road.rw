package com.roadnet.model;

import com.roadnet.model.enums.ChatSuggestionTrigger;
import jakarta.persistence.Column;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.util.Map;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "chat_suggestions")
public class ChatSuggestion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "link_id")
    private ManagedProfileLink link;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private ChatSuggestionTrigger triggerType;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, length = 1000)
    private String body;

    @Column(length = 50)
    private String actionLabel;

    @Column(length = 100)
    private String actionEndpoint;

    /**
     * Mapped as JSON rather than as a String holding JSON text. Hibernate 6 binds
     * a String to a jsonb column as varchar, which Postgres rejects with
     * "column action_payload is of type jsonb but expression is of type character
     * varying" — a 500 on every Road Manager "Add person", because the row insert
     * happens after the account is already created.
     */
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private Map<String, Object> actionPayload;

    private LocalDateTime readAt;

    @Column(nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public ManagedProfileLink getLink() { return link; }
    public void setLink(ManagedProfileLink link) { this.link = link; }
    public ChatSuggestionTrigger getTriggerType() { return triggerType; }
    public void setTriggerType(ChatSuggestionTrigger triggerType) { this.triggerType = triggerType; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getBody() { return body; }
    public void setBody(String body) { this.body = body; }
    public String getActionLabel() { return actionLabel; }
    public void setActionLabel(String actionLabel) { this.actionLabel = actionLabel; }
    public String getActionEndpoint() { return actionEndpoint; }
    public void setActionEndpoint(String actionEndpoint) { this.actionEndpoint = actionEndpoint; }
    public Map<String, Object> getActionPayload() { return actionPayload; }
    public void setActionPayload(Map<String, Object> actionPayload) { this.actionPayload = actionPayload; }
    public LocalDateTime getReadAt() { return readAt; }
    public void setReadAt(LocalDateTime readAt) { this.readAt = readAt; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}