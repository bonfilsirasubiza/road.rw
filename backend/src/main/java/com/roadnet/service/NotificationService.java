package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.Broadcast;
import com.roadnet.model.Notification;
import com.roadnet.model.NotificationLog;
import com.roadnet.model.NotificationTemplate;
import com.roadnet.model.User;
import com.roadnet.model.enums.BroadcastStatus;
import com.roadnet.model.enums.NotificationEventType;
import com.roadnet.model.enums.NotificationLogStatus;
import com.roadnet.model.enums.NotificationType;
import com.roadnet.repository.BroadcastRepository;
import com.roadnet.repository.NotificationLogRepository;
import com.roadnet.repository.NotificationRepository;
import com.roadnet.repository.NotificationTemplateRepository;
import com.roadnet.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final NotificationTemplateRepository templateRepository;
    private final BroadcastRepository broadcastRepository;
    private final NotificationLogRepository notificationLogRepository;
    private final AuditService auditService;
    private final ChatEventService chatEventService;
    private final UserRepository userRepository;
    private final MailService mailService;

    public NotificationService(NotificationRepository notificationRepository,
                               NotificationTemplateRepository templateRepository,
                               BroadcastRepository broadcastRepository,
                               NotificationLogRepository notificationLogRepository,
                               AuditService auditService,
                               ChatEventService chatEventService,
                               UserRepository userRepository,
                               MailService mailService) {
        this.notificationRepository = notificationRepository;
        this.templateRepository = templateRepository;
        this.broadcastRepository = broadcastRepository;
        this.notificationLogRepository = notificationLogRepository;
        this.auditService = auditService;
        this.chatEventService = chatEventService;
        this.userRepository = userRepository;
        this.mailService = mailService;
    }

    public Notification createNotification(Long userId, NotificationType type,
                                           String title, String message, Long referenceId) {
        return createNotification(userId, type, title, message, referenceId, null);
    }

    /**
     * Fallback destination for a notification type when the caller did not supply
     * an explicit one. Keeps every notification actionable: the client can always
     * navigate somewhere meaningful instead of dead-ending on the list.
     */
    public String defaultActionUrl(NotificationType type) {
        if (type == null) {
            return "/notifications";
        }
        return switch (type) {
            case INTRODUCTION_RECEIVED, INTRODUCTION_DECLINED, INTRODUCTION_CANCELLED,
                 FRIEND_REQUEST_RECEIVED, FRIEND_REQUEST_DECLINED, FRIEND_REQUEST_CANCELLED ->
                    NotificationAction.INTRODUCTIONS;
            case INTRODUCTION_ACCEPTED, CONNECTION_CREATED, FRIEND_REQUEST_ACCEPTED,
                 CONNECTION_CHAT_SUGGESTED, MESSAGE ->
                    NotificationAction.CONNECTIONS;
            case CONNECTION_REMOVED, CONNECTION_CLOSE_REQUESTED, CONNECTION_CLOSE_APPROVED,
                 CONNECTION_CLOSE_DECLINED, CONNECTION_CLOSE_CANCELLED,
                 DIVORCE_REQUESTED, DIVORCE_CANCELLED, DIVORCE_COMPLETED ->
                    NotificationAction.CONNECTIONS;
            case MOMENT_COMMENT, MOMENT_REACTION -> NotificationAction.MOMENTS;
            case BOOKING_REQUESTED, BOOKING_CONFIRMED, BOOKING_DECLINED, BOOKING_COMPLETED ->
                    NotificationAction.MARKETPLACE;
            case REVIEW_RECEIVED -> NotificationAction.PROFILE;
            case ACCOUNT_VERIFIED -> NotificationAction.PROFILE;
            case ACCOUNT_SECURITY -> NotificationAction.SETTINGS;
            case PROFILE_LIKED, PASSPORT_UPDATED -> NotificationAction.DISCOVER;
            case PARTNER_APPLICATION_RECEIVED, PARTNER_ACCOUNT_APPROVED, PARTNER_ACCOUNT_REJECTED ->
                    NotificationAction.PROFILE;
            case SUBSCRIPTION_ACTIVATED, SUBSCRIPTION_CHANGED -> NotificationAction.SUBSCRIPTION;
            case ROAD_MANAGER_REQUEST, ROAD_MANAGER_ACCEPTED, ROAD_MANAGER_DECLINED,
                 ROAD_MANAGER_REQUEST_CANCELLED, ROAD_MANAGER_REVOKED, ROAD_MANAGER_PROFILE_UPDATED,
                 ROAD_MANAGER_STATUS_UPDATED, ROAD_MANAGER_APPOINTMENT_CREATED,
                 ROAD_MANAGER_APPOINTMENT_UPDATED, ROAD_MANAGER_APPOINTMENT_CANCELLED,
                 ROAD_MANAGER_APPOINTMENT_CONFIRMED, ROAD_MANAGER_ANNOUNCEMENT ->
                    NotificationAction.ROAD_MANAGER;
            case MESSAGE_ALLOWANCE_WARNING, MESSAGE_ALLOWANCE_REACHED -> NotificationAction.SUBSCRIPTION;
            case WALLET_WITHDRAWAL_REQUESTED, WALLET_WITHDRAWAL_APPROVED,
                 WALLET_WITHDRAWAL_REJECTED, WALLET_WITHDRAWAL_PAID ->
                    NotificationAction.ROAD_CARDS;
            case FANTASY_INTEREST_RECEIVED, FANTASY_EXPERIENCE_APPROVED, FANTASY_EXPERIENCE_REJECTED ->
                    NotificationAction.FANTASY_MINE;
            case FANTASY_INVITATION_RECEIVED, FANTASY_INVITATION_ACCEPTED, FANTASY_INVITATION_DECLINED,
                 FANTASY_INVITATION_WITHDRAWN ->
                    NotificationAction.FANTASY_INVITATIONS;
            case FANTASY_MATCH_FOUND -> NotificationAction.FANTASY_MATCHES;
            case FANTASY_PLAN_CREATED, FANTASY_PLAN_REMINDER, FANTASY_PLAN_CANCELLED -> NotificationAction.FANTASY_PLANS;
            case FANTASY_SAFETY -> NotificationAction.FANTASY_SAFETY;
        };
    }

    public Notification createNotification(Long userId, NotificationType type,
                                           String title, String message, Long referenceId,
                                           String actionUrl) {
        String target = (actionUrl == null || actionUrl.isBlank())
                ? defaultActionUrl(type)
                : actionUrl;
        Notification n = new Notification(userId, type, title, message);
        n.setReferenceId(referenceId);
        n.setActionUrl(target);
        Notification saved = notificationRepository.save(n);
        Map<String, Object> event = new LinkedHashMap<>();
        event.put("type", "notification");
        event.put("id", saved.getId());
        event.put("notificationType", type);
        event.put("title", title);
        event.put("message", message);
        event.put("referenceId", referenceId);
        event.put("actionUrl", target);
        chatEventService.sendWs(userId, event);
        sendEmailForNotification(userId, title, message);
        return saved;
    }

    /**
     * Creates a notification only when no row already exists for the same
     * recipient, type and reference id. Used for threshold/state events
     * (free-message warning, limit reached) that must not accumulate
     * duplicates if the same state is observed again (retries, repeated
     * event handling).
     */
    public Notification createNotificationOnce(Long userId, NotificationType type,
                                               String title, String message, Long referenceId,
                                               String actionUrl) {
        if (notificationRepository.existsByUserIdAndTypeAndReferenceId(userId, type, referenceId)) {
            return null;
        }
        return createNotification(userId, type, title, message, referenceId, actionUrl);
    }

    public Map<String, Object> getNotifications(Long userId, int page, int size) {
        int safeSize = Math.min(Math.max(size, 1), 50);
        int safePage = Math.max(page, 0);
        Pageable pageable = PageRequest.of(safePage, safeSize);
        Page<Notification> result = notificationRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable);
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("items", result.getContent());
        response.put("total", result.getTotalElements());
        response.put("page", safePage);
        response.put("size", safeSize);
        response.put("pages", result.getTotalPages());
        response.put("last", result.isLast());
        return response;
    }

    public long getUnreadCount(Long userId) {
        return notificationRepository.countByUserIdAndReadFalse(userId);
    }

    /** Newest unread notification, or empty when the member is all caught up. */
    @Transactional(readOnly = true)
    public Optional<Notification> getLatestUnread(Long userId) {
        return notificationRepository.findFirstByUserIdAndReadFalseOrderByCreatedAtDesc(userId);
    }

    public void markAsRead(Long userId, Long notificationId) {
        Notification n = notificationRepository.findByIdAndUserId(notificationId, userId)
                .orElseThrow(() -> new ApiException("Notification not found", HttpStatus.NOT_FOUND));
        if (!n.isRead()) {
            n.setRead(true);
            notificationRepository.save(n);
        }
    }

    public void markAllAsRead(Long userId) {
        List<Notification> unread = notificationRepository.findByUserIdOrderByCreatedAtDesc(userId);
        for (Notification n : unread) {
            if (!n.isRead()) {
                n.setRead(true);
                notificationRepository.save(n);
            }
        }
    }

    private void sendEmailForNotification(Long userId, String title, String message) {
        if (userId == null || !mailService.isEnabled()) {
            return;
        }
        userRepository.findById(userId).ifPresent(user -> {
            String to = user.getEmail();
            String safeTitle = title == null || title.isBlank() ? "ROAD.rw notification" : title;
            String lead = message == null || message.isBlank() ? "You have a new notification on ROAD.rw." : message;
            mailService.sendNotification(to, "ROAD.rw — " + safeTitle, lead,
                    "<p>View the full details in your ROAD.rw notification centre.</p>");
        });
    }

    public List<NotificationTemplate> listTemplates() {
        return templateRepository.findAllByOrderByEventTypeAsc();
    }

    public NotificationTemplate saveTemplate(Long adminUserId, NotificationTemplate template, String ipAddress) {
        if (template.getEventType() == null || template.getChannel() == null) {
            throw new ApiException("Template requires an event type and channel", HttpStatus.BAD_REQUEST);
        }
        if (template.getSubject() == null || template.getSubject().isBlank()
                || template.getBody() == null || template.getBody().isBlank()) {
            throw new ApiException("Template requires a subject and body", HttpStatus.BAD_REQUEST);
        }
        NotificationTemplate saved = templateRepository.save(template);
        auditService.record(adminUserId, "TEMPLATE_SAVED", "NotificationTemplate",
                String.valueOf(saved.getId()), null, saved, ipAddress);
        return saved;
    }

    public Map<String, Object> listLogs(String status, String eventType, int page, int size) {
        List<NotificationLog> logs;
        if (status != null && !status.isBlank()) {
            NotificationLogStatus logStatus;
            try {
                logStatus = NotificationLogStatus.valueOf(status.trim().toUpperCase());
            } catch (IllegalArgumentException e) {
                throw new ApiException("Unknown log status: " + status, HttpStatus.BAD_REQUEST);
            }
            logs = notificationLogRepository.findByStatusOrderByCreatedAtDesc(logStatus);
        } else {
            logs = notificationLogRepository.findAllByOrderByCreatedAtDesc();
        }

        if (eventType != null && !eventType.isBlank()) {
            NotificationEventType type;
            try {
                type = NotificationEventType.valueOf(eventType.trim().toUpperCase());
            } catch (IllegalArgumentException e) {
                throw new ApiException("Unknown event type: " + eventType, HttpStatus.BAD_REQUEST);
            }
            List<Long> templateIds = templateRepository.findAll().stream()
                    .filter(t -> t.getEventType() == type)
                    .map(NotificationTemplate::getId)
                    .collect(Collectors.toList());
            logs = logs.stream().filter(l -> templateIds.contains(l.getTemplateId())).collect(Collectors.toList());
        }

        int safeSize = Math.min(Math.max(size, 1), 100);
        int safePage = Math.max(page, 0);
        int fromIndex = Math.min(safePage * safeSize, logs.size());
        int toIndex = Math.min(fromIndex + safeSize, logs.size());
        List<NotificationLog> pageItems = logs.isEmpty() ? new ArrayList<>()
                : new ArrayList<>(logs.subList(fromIndex, toIndex));

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("items", pageItems);
        response.put("total", logs.size());
        response.put("page", safePage);
        response.put("size", safeSize);
        return response;
    }

    public List<Broadcast> listBroadcasts() {
        return broadcastRepository.findAllByOrderByCreatedAtDesc();
    }

    public Broadcast createBroadcast(Long adminUserId, Broadcast broadcast, String ipAddress) {
        if (broadcast.getTitle() == null || broadcast.getTitle().isBlank()
                || broadcast.getBody() == null || broadcast.getBody().isBlank()) {
            throw new ApiException("Broadcast requires a title and body", HttpStatus.BAD_REQUEST);
        }
        if (broadcast.getStatus() == null) {
            broadcast.setStatus(BroadcastStatus.DRAFT);
        }
        Broadcast saved = broadcastRepository.save(broadcast);
        auditService.record(adminUserId, "BROADCAST_CREATED", "Broadcast",
                String.valueOf(saved.getId()), null, saved, ipAddress);
        return saved;
    }

    public Broadcast sendBroadcast(Long adminUserId, Long broadcastId, String ipAddress) {
        Broadcast broadcast = broadcastRepository.findById(broadcastId)
                .orElseThrow(() -> new ApiException("Broadcast not found: " + broadcastId, HttpStatus.NOT_FOUND));
        broadcast.setStatus(BroadcastStatus.SENT);
        Broadcast saved = broadcastRepository.save(broadcast);
        auditService.record(adminUserId, "BROADCAST_SENT", "Broadcast",
                String.valueOf(saved.getId()), null, saved, ipAddress);
        return saved;
    }

    public Map<String, Object> getNotificationStats() {
        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("totalNotifications", notificationRepository.count());

        Map<String, Long> broadcastsByStatus = new LinkedHashMap<>();
        for (BroadcastStatus status : BroadcastStatus.values()) {
            broadcastsByStatus.put(status.name(), broadcastRepository.findAll().stream()
                    .filter(b -> b.getStatus() == status).count());
        }
        stats.put("broadcastsByStatus", broadcastsByStatus);

        Map<String, Long> logsByStatus = new LinkedHashMap<>();
        for (NotificationLogStatus status : NotificationLogStatus.values()) {
            logsByStatus.put(status.name(), notificationLogRepository.countByStatus(status));
        }
        stats.put("logsByStatus", logsByStatus);

        stats.put("templates", templateRepository.count());
        stats.put("broadcasts", broadcastRepository.count());
        return stats;
    }
}
