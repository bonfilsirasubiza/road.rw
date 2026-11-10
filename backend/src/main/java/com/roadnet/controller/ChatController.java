package com.roadnet.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.roadnet.exception.ApiException;
import com.roadnet.exception.ErrorCodes;
import com.roadnet.model.Connection;
import com.roadnet.model.Message;
import com.roadnet.model.MessageReaction;
import com.roadnet.model.User;
import com.roadnet.model.enums.NotificationType;
import com.roadnet.repository.ConnectionRepository;
import com.roadnet.repository.MessageReactionRepository;
import com.roadnet.repository.MessageRepository;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.AttachmentPolicy;
import com.roadnet.service.AttachmentStorageService;
import com.roadnet.service.ChatEntitlementService;
import com.roadnet.service.ChatEventService;
import com.roadnet.service.ConnectionClosureService;
import com.roadnet.service.MessageAllowanceService;
import com.roadnet.service.ModerationService;
import com.roadnet.service.NotificationAction;
import com.roadnet.service.NotificationService;
import com.roadnet.service.PlanAccessService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.UrlResource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private final MessageRepository messageRepository;
    private final ConnectionRepository connectionRepository;
    private final MessageReactionRepository messageReactionRepository;
    private final NotificationService notificationService;
    private final ChatEventService chatEventService;
    private final ObjectMapper objectMapper;
    private final String uploadsDir;
    private final com.roadnet.service.FileValidationService fileValidationService;
    private final ModerationService moderationService;
    private final com.roadnet.service.AccessFormulaService accessFormulaService;
    private final com.roadnet.service.MessageAllowanceService messageAllowanceService;
    private final ChatEntitlementService chatEntitlementService;
    private final PlanAccessService planAccessService;
    private final AttachmentStorageService attachmentStorageService;
    private final ConnectionClosureService connectionClosureService;

    private static final DateTimeFormatter FMT = DateTimeFormatter.ISO_LOCAL_DATE_TIME;
    private static final int MAX_TEXT = 4000;

    public ChatController(MessageRepository messageRepository,
                          ConnectionRepository connectionRepository,
                          MessageReactionRepository messageReactionRepository,
                          NotificationService notificationService,
                          ChatEventService chatEventService,
                          ObjectMapper objectMapper,
                          @Value("${roadnet.uploads.dir}") String uploadsDir,
                          com.roadnet.service.FileValidationService fileValidationService,
                          ModerationService moderationService,
                          com.roadnet.service.AccessFormulaService accessFormulaService,
                          com.roadnet.service.MessageAllowanceService messageAllowanceService,
                          ChatEntitlementService chatEntitlementService,
                          PlanAccessService planAccessService,
                          AttachmentStorageService attachmentStorageService,
                          ConnectionClosureService connectionClosureService) {
        this.messageRepository = messageRepository;
        this.connectionRepository = connectionRepository;
        this.messageReactionRepository = messageReactionRepository;
        this.notificationService = notificationService;
        this.chatEventService = chatEventService;
        this.objectMapper = objectMapper;
        this.uploadsDir = uploadsDir;
        this.fileValidationService = fileValidationService;
        this.moderationService = moderationService;
        this.accessFormulaService = accessFormulaService;
        this.messageAllowanceService = messageAllowanceService;
        this.chatEntitlementService = chatEntitlementService;
        this.planAccessService = planAccessService;
        this.attachmentStorageService = attachmentStorageService;
        this.connectionClosureService = connectionClosureService;
    }

    private Connection authorizedConnection(Long connectionId, Long userId) {
        Connection conn = authorizedConnectionForRead(connectionId, userId);
        if (!conn.isActive()) {
            throw new ApiException("This connection is no longer active", HttpStatus.BAD_REQUEST);
        }
        return conn;
    }

    /**
     * Read-side authorization: a participant may always load the thread, even
     * after the connection was dissolved, so the historical transcript stays
     * readable. Writes still go through {@link #authorizedConnection}, which
     * additionally requires the connection to be active.
     */
    private Connection authorizedConnectionForRead(Long connectionId, Long userId) {
        Connection conn = connectionRepository.findById(connectionId)
                .orElseThrow(() -> new ApiException("Connection not found", HttpStatus.NOT_FOUND));
        boolean participant = conn.getUserAId().equals(userId) || conn.getUserBId().equals(userId);
        if (!participant) {
            throw new ApiException("You are not part of this connection", HttpStatus.FORBIDDEN);
        }
        return conn;
    }

    private Long otherParty(Connection conn, Long userId) {
        return conn.getUserAId().equals(userId) ? conn.getUserBId() : conn.getUserAId();
    }

    private Message requireMessage(Long connectionId, Long messageId) {
        return messageRepository.findByIdAndConnectionId(messageId, connectionId)
                .orElseThrow(() -> new ApiException("Message not found", HttpStatus.NOT_FOUND));
    }

    /**
     * Blocks any write to a thread while a close ("divorce") request is open.
     *
     * <p>The peer has not had a chance to respond yet, so allowing the
     * conversation to continue would let one side keep talking — or keep
     * reacting — after asking to end it. Reads, receipts and the typing
     * indicator stay available so the thread still feels alive.
     */
    private void requireWritable(Long connectionId) {
        if (connectionClosureService.isReadOnly(connectionId)) {
            throw new ApiException("This chat is read-only while a connection close request is pending.",
                    HttpStatus.LOCKED);
        }
    }

    private void validateText(String content) {
        if (content == null || content.isBlank()) {
            throw new ApiException("Message content is required", HttpStatus.BAD_REQUEST);
        }
        if (content.length() > MAX_TEXT) {
            throw new ApiException("Message is too long", HttpStatus.BAD_REQUEST);
        }
    }

    /**
     * Reads the caller's {@code protectedMessage} flag and gates it server-side.
     *
     * <p>Deliberately strict about coercion: a crafted body carrying the string
     * {@code "true"} or {@code 1} must not silently enable protection the plan
     * does not include, and must not be treated as {@code false} either, which
     * would hand the member an unprotected message they believed was protected.
     * Anything other than a real boolean is a 400.
     */
    private boolean requireProtectedFlag(User me, Map<String, Object> body) {
        Object raw = body.get("protectedMessage");
        if (raw == null) {
            return false;
        }
        if (!(raw instanceof Boolean flag)) {
            throw new ApiException("protectedMessage must be a boolean", HttpStatus.BAD_REQUEST);
        }
        if (flag) {
            chatEntitlementService.require(me, com.roadnet.model.enums.ChatFeature.PROTECTED_MESSAGE);
        }
        return flag;
    }

    /**
     * The chat capability map for the signed-in member. The client renders from
     * this so the paid/free boundary is decided in one place, and so the
     * upgrade tooltip and the server guard can never disagree.
     */
    @GetMapping("/entitlements")
    public Map<String, Object> entitlements() {
        User me = CurrentUser.get();
        Map<String, Object> result = new LinkedHashMap<>(chatEntitlementService.entitlements(me));
        // Pending close requests, so the composer can render read-only without
        // a second round trip on page load.
        result.put("pendingClosures", connectionClosureService.getPendingClosures(me.getId()));
        result.put("limits", messageAllowanceService.quota(me));
        result.put("planAccess", planAccessService.matrix(me));
        return result;
    }

    /**
     * The free-message window, on its own.
     *
     * <p>The chat header polls this when the countdown reaches zero to re-enable
     * the composer without a page reload, so it must be cheap and must return
     * exactly the same numbers {@code POST /messages} enforces.
     */
    @GetMapping("/limits")
    public Map<String, Object> limits() {
        User me = CurrentUser.get();
        Map<String, Object> result = new LinkedHashMap<>(messageAllowanceService.quota(me));
        result.put("now", FMT.format(LocalDateTime.now()));
        return result;
    }

    @GetMapping("/summary")
    public Map<String, Object> chatSummary() {
        User me = CurrentUser.get();
        List<Connection> conns = connectionRepository.findByUserAIdOrUserBId(me.getId(), me.getId());
        List<Map<String, Object>> items = new ArrayList<>();
        for (Connection c : conns) {
            if (!c.isActive()) continue;
            Long other = otherParty(c, me.getId());
            Map<String, Object> item = new HashMap<>();
            item.put("connectionId", c.getId());
            item.put("otherUserId", other);
            item.put("online", chatEventService.isOnline(c.getId(), other));
            Optional<Message> last = messageRepository
                    .findTop1ByConnectionIdAndDeletedFalseAndProtectedMessageFalseOrderByIdDesc(c.getId());
            item.put("lastMessage", last.map(m -> toMessagePreview(m, me.getId())).orElse(null));
            item.put("unread", messageRepository.countByConnectionIdAndReceiverIdAndReadFalse(c.getId(), me.getId()));
            items.add(item);
        }
        Map<String, Object> result = new HashMap<>();
        result.put("summaries", items);
        return result;
    }

    @GetMapping("/{connectionId}/messages")
    @Transactional
    public Map<String, Object> getMessages(@PathVariable Long connectionId,
                                           @RequestParam(required = false) Long before,
                                           @RequestParam(defaultValue = "40") int limit) {
        User me = CurrentUser.get();
        Connection conn = authorizedConnectionForRead(connectionId, me.getId());
        int size = Math.max(1, Math.min(limit, 50));

        List<Message> messages;
        if (before != null) {
            messages = messageRepository.findTop40ByConnectionIdAndIdLessThanOrderByIdDesc(connectionId, before);
        } else {
            messages = messageRepository.findTop40ByConnectionIdOrderByIdDesc(connectionId);
        }
        List<Message> page = messages.size() > size ? messages.subList(0, size) : messages;

        messageRepository.markAllRead(connectionId, me.getId());

        List<Map<String, Object>> list = new ArrayList<>();
        for (Message m : page) {
            list.add(toMessageMap(m, me.getId()));
        }

        boolean hasMore = messages.size() > size || page.size() >= 40;
        Map<String, Object> result = new HashMap<>();
        result.put("connectionId", connectionId);
        result.put("otherUserId", otherParty(conn, me.getId()));
        result.put("messages", list);
        result.put("hasMore", hasMore && !page.isEmpty());
        return result;
    }

    @PostMapping("/{connectionId}/messages")
    @Transactional
    public Map<String, Object> sendMessage(@PathVariable Long connectionId,
                                           @RequestBody Map<String, Object> body) {
        User me = CurrentUser.get();
        Connection conn = authorizedConnection(connectionId, me.getId());
        requireWritable(connectionId);
        String content = body.get("content") == null ? null : body.get("content").toString();
        validateText(content);
        chatEntitlementService.require(me, com.roadnet.model.enums.ChatFeature.TEXT_MESSAGE);
        boolean protectedMessage = requireProtectedFlag(me, body);
        Long receiverId = otherParty(conn, me.getId());

        Message msg = new Message();
        msg.setConnectionId(connectionId);
        msg.setSenderId(me.getId());
        msg.setReceiverId(receiverId);
        msg.setContent(content.trim());
        msg.setType(Message.MessageType.TEXT);
        msg.setProtectedMessage(protectedMessage);
        applyReply(msg, body.get("replyToMessageId"));
        int freeSent = messageAllowanceService.consumeOne(me);
        messageRepository.save(msg);

        notifyReceiver(receiverId, me, connectionId);
        notifyFreeAllowance(me.getId(), freeSent);
        Map<String, Object> map = toMessageMap(msg, me.getId());
        boolean unlimited = messageAllowanceService.hasQualifyingAccess(me);
        map.put("freeMessagesUsed", unlimited ? -1 : Math.min(freeSent, MessageAllowanceService.MAX_FREE_MESSAGES));
        // The client keys its composer state off this exact name; without it the
        // counter never moved and the block only appeared after a reload.
        map.put("freeMessagesRemaining", unlimited
                ? Integer.MAX_VALUE
                : Math.max(0, MessageAllowanceService.MAX_FREE_MESSAGES - freeSent));
        map.putAll(messageAllowanceService.quota(me));
        // The 10th message goes out normally, but it is the last one until the
        // UTC day rolls over — so it carries the upgrade notice with it rather
        // than waiting for the next send to fail with a bare error. The limit
        // has been reached at this point, so this is not a pre-emptive warning.
        if (messageAllowanceService.isLastFreeMessage(freeSent, me)) {
            map.put("upgradeNotice", MessageAllowanceService.UPGRADE_DIRECTIVE);
            map.put("lastFreeMessage", true);
        }
        broadcastEvent("new_message", connectionId, me.getId(), receiverId, map);
        return map;
    }

    @PatchMapping("/{connectionId}/messages/{messageId}")
    @Transactional
    public Map<String, Object> editMessage(@PathVariable Long connectionId, @PathVariable Long messageId,
                                           @RequestBody Map<String, String> body) {
        User me = CurrentUser.get();
        Connection conn = authorizedConnection(connectionId, me.getId());
        requireWritable(connectionId);
        Message msg = requireMessage(connectionId, messageId);

        if (!msg.getSenderId().equals(me.getId())) {
            throw new ApiException("You can only edit your own messages", HttpStatus.FORBIDDEN);
        }
        if (msg.isDeleted()) {
            throw new ApiException("This message was deleted", HttpStatus.BAD_REQUEST);
        }
        if (msg.getType() != Message.MessageType.TEXT) {
            throw new ApiException("Only text messages can be edited", HttpStatus.BAD_REQUEST);
        }
        chatEntitlementService.require(me, com.roadnet.model.enums.ChatFeature.EDIT_MESSAGE);
        String content = body.get("content");
        validateText(content);

        msg.setContent(content.trim());
        msg.setEditedAt(LocalDateTime.now());
        messageRepository.save(msg);

        Map<String, Object> map = toMessageMap(msg, me.getId());
        broadcastEvent("message_edited", connectionId, me.getId(), otherParty(conn, me.getId()), map);
        return map;
    }

    @DeleteMapping("/{connectionId}/messages/{messageId}")
    @Transactional
    public Map<String, Object> deleteMessage(@PathVariable Long connectionId, @PathVariable Long messageId) {
        User me = CurrentUser.get();
        Connection conn = authorizedConnection(connectionId, me.getId());
        requireWritable(connectionId);
        Message msg = requireMessage(connectionId, messageId);

        if (!msg.getSenderId().equals(me.getId())) {
            throw new ApiException("You can only delete your own messages", HttpStatus.FORBIDDEN);
        }
        if (msg.isDeleted()) {
            throw new ApiException("This message was already deleted", HttpStatus.BAD_REQUEST);
        }

        msg.setDeleted(true);
        msg.setDeletedAt(LocalDateTime.now());
        msg.setContent("");
        msg.setType(Message.MessageType.TEXT);
        msg.setAttachmentUrl(null);
        msg.setAttachmentName(null);
        msg.setAttachmentSize(null);
        msg.setAttachmentMimeType(null);
        msg.setReplyToMessageId(null);
        messageRepository.save(msg);

        Map<String, Object> map = toMessageMap(msg, me.getId());
        broadcastEvent("message_deleted", connectionId, me.getId(), otherParty(conn, me.getId()), map);
        return map;
    }

    /**
     * React to a message with a single emoji (one reaction per user).
     * Sending the same emoji again toggles the reaction off.
     */
    @PostMapping("/{connectionId}/messages/{messageId}/reactions")
    @Transactional
    public Map<String, Object> reactToMessage(@PathVariable Long connectionId, @PathVariable Long messageId,
                                              @RequestBody Map<String, String> body) {
        User me = CurrentUser.get();
        Connection conn = authorizedConnection(connectionId, me.getId());
        requireWritable(connectionId);
        Message msg = requireMessage(connectionId, messageId);
        if (msg.isDeleted()) {
            throw new ApiException("This message was deleted", HttpStatus.BAD_REQUEST);
        }
        chatEntitlementService.require(me, com.roadnet.model.enums.ChatFeature.REACTIONS);
        String emoji = body.get("emoji");
        if (emoji == null || emoji.trim().isEmpty() || emoji.trim().length() > 16) {
            throw new ApiException("emoji is required (max 16 characters)", HttpStatus.BAD_REQUEST);
        }
        emoji = emoji.trim();

        MessageReaction existing = messageReactionRepository.findByMessageIdAndUserId(messageId, me.getId()).orElse(null);
        if (existing != null) {
            if (existing.getEmoji().equals(emoji)) {
                messageReactionRepository.delete(existing);
            } else {
                existing.setEmoji(emoji);
                messageReactionRepository.save(existing);
            }
        } else {
            messageReactionRepository.save(new MessageReaction(messageId, me.getId(), emoji));
        }

        Map<String, Object> map = toMessageMap(msg, me.getId());
        Map<String, Object> recipientMap = toMessageMap(msg, otherParty(conn, me.getId()));
        broadcastEvent("message_reacted", connectionId, me.getId(), otherParty(conn, me.getId()), recipientMap);
        return map;
    }

    @PostMapping("/{connectionId}/read")
    @Transactional
    public Map<String, Object> markRead(@PathVariable Long connectionId) {
        User me = CurrentUser.get();
        Connection conn = authorizedConnection(connectionId, me.getId());
        int count = messageRepository.markAllRead(connectionId, me.getId());
        chatEventService.sendTo(connectionId, otherParty(conn, me.getId()),
                Map.of("type", "read", "connectionId", connectionId));
        return Map.of("count", count);
    }

    @PostMapping("/{connectionId}/typing")
    public Map<String, Object> typing(@PathVariable Long connectionId, @RequestBody Map<String, String> body) {
        User me = CurrentUser.get();
        Connection conn = authorizedConnection(connectionId, me.getId());
        // The typing indicator is free on every plan, but a read-only thread has
        // no composer, so there is nothing to announce.
        if (connectionClosureService.isReadOnly(connectionId)) {
            return Map.of("ok", true, "suppressed", true);
        }
        boolean isTyping = Boolean.parseBoolean(body.getOrDefault("typing", "false"));
        chatEventService.sendTo(connectionId, otherParty(conn, me.getId()),
                Map.of("type", "typing", "connectionId", connectionId, "userId", me.getId(), "typing", isTyping));
        return Map.of("ok", true);
    }

    @PostMapping("/{connectionId}/recording")
    public Map<String, Object> recording(@PathVariable Long connectionId, @RequestBody Map<String, String> body) {
        User me = CurrentUser.get();
        Connection conn = authorizedConnection(connectionId, me.getId());
        if (connectionClosureService.isReadOnly(connectionId)) {
            return Map.of("ok", true, "suppressed", true);
        }
        boolean isRecording = Boolean.parseBoolean(body.getOrDefault("recording", "false"));
        chatEventService.sendTo(connectionId, otherParty(conn, me.getId()),
                Map.of("type", "recording", "connectionId", connectionId, "userId", me.getId(), "recording", isRecording));
        return Map.of("ok", true);
    }

    @GetMapping("/{connectionId}/search")
    public Map<String, Object> search(@PathVariable Long connectionId,
                                      @RequestParam String q,
                                      @RequestParam(defaultValue = "0") int page,
                                      @RequestParam(defaultValue = "20") int size) {
        User me = CurrentUser.get();
        authorizedConnection(connectionId, me.getId());
        if (q == null || q.isBlank()) {
            throw new ApiException("Search query is required", HttpStatus.BAD_REQUEST);
        }
        int pageSize = Math.max(1, Math.min(size, 50));
        Pageable pageable = PageRequest.of(Math.max(0, page), pageSize);
        Page<Message> results = messageRepository.search(connectionId, q.trim(), pageable);

        List<Map<String, Object>> list = new ArrayList<>();
        for (Message m : results.getContent()) {
            list.add(toMessagePreview(m, me.getId()));
        }
        Map<String, Object> map = new HashMap<>();
        map.put("results", list);
        map.put("total", results.getTotalElements());
        map.put("page", results.getNumber());
        map.put("hasMore", results.hasNext());
        return map;
    }

    @PostMapping(value = "/{connectionId}/attachments", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Transactional
    public Map<String, Object> uploadAttachment(@PathVariable Long connectionId,
                                                @RequestParam("file") MultipartFile file,
                                                @RequestParam(value = "caption", required = false) String caption,
                                                @RequestParam(value = "replyToMessageId", required = false) Long replyToMessageId) {
        User me = CurrentUser.get();
        Connection conn = authorizedConnection(connectionId, me.getId());
        requireWritable(connectionId);

        if (file == null || file.isEmpty()) {
            throw new ApiException("No file supplied", HttpStatus.BAD_REQUEST,
                    ErrorCodes.FILE_EMPTY);
        }
        // Bytes first, then the plan. A member on the wrong plan should not be told
        // their file is fine when it is not, and a member on the right plan should
        // not be charged an upgrade prompt for a file that was never allowed anyway.
        fileValidationService.validateAttachment(file);

        // Free is text only, so every attachment category — including voice notes —
        // is Gold and above. The gate is resolved per category anyway so the refusal
        // names what was actually uploaded instead of a generic "attachments are paid".
        String contentType = file.getContentType();
        Message.MessageType category = AttachmentStorageService.categoryOf(contentType);
        chatEntitlementService.require(me,
                chatEntitlementService.attachmentFeatureFor(category));

        if (AttachmentPolicy.exceedsHardLimit(file.getSize())) {
            throw new ApiException("This file is too large to send. The maximum is "
                            + AttachmentPolicy.megabytes(AttachmentPolicy.hardMaxBytes()) + ".",
                    HttpStatus.PAYLOAD_TOO_LARGE,
                    ErrorCodes.FILE_TOO_LARGE,
                    Map.of("hardMaxBytes", AttachmentPolicy.hardMaxBytes(),
                            "size", file.getSize(),
                            "softMaxBytes", AttachmentPolicy.MAX_ATTACHMENT_BYTES));
        }

        Long receiverId = otherParty(conn, me.getId());
        AttachmentStorageService.StoredAttachment stored = attachmentStorageService.store(file, connectionId);

        String cleanCaption = caption == null ? "" : caption.trim();
        try {
            var result = moderationService.moderate(file.getBytes(), stored.url(), me.getId(), "chat_attachment");
            moderationService.enforceApproved(result, "Attachment");
        } catch (IOException ex) {
            throw new ApiException("Could not read attachment for moderation", HttpStatus.INTERNAL_SERVER_ERROR);
        }

        Message msg = new Message();
        msg.setConnectionId(connectionId);
        msg.setSenderId(me.getId());
        msg.setReceiverId(receiverId);
        msg.setContent(cleanCaption.isEmpty() ? stored.displayName() : cleanCaption);
        msg.setType(stored.type());
        msg.setAttachmentUrl(stored.url());
        msg.setAttachmentName(stored.displayName());
        msg.setAttachmentSize(stored.size());
        msg.setAttachmentMimeType(stored.mimeType());
        applyReply(msg, replyToMessageId);
        messageRepository.save(msg);

        notifyReceiver(receiverId, me, connectionId);
        Map<String, Object> map = toMessageMap(msg, me.getId());
        // Tells the client the file was bundled so it can label the message.
        map.put("attachmentCompressed", stored.compressed());
        broadcastEvent("new_message", connectionId, me.getId(), receiverId, map);
        return map;
    }

    @GetMapping(value = "/{connectionId}/attachments/{fileName}", produces = MediaType.ALL_VALUE)
    public ResponseEntity<UrlResource> downloadAttachment(@PathVariable Long connectionId,
                                                          @PathVariable String fileName) {
        User me = CurrentUser.get();
        Connection conn = authorizedConnection(connectionId, me.getId());

        chatEntitlementService.require(me, com.roadnet.model.enums.ChatFeature.FILE_SHARE);

        String canonicalUrl = "/api/chat/" + connectionId + "/attachments/" + fileName;
        List<Message> matches = messageRepository.findByConnectionIdAndAttachmentUrl(connectionId, canonicalUrl);
        Message owner = matches.stream().filter(m -> !m.isDeleted()).findFirst().orElse(null);
        if (owner == null) {
            throw new ApiException("Attachment not found", HttpStatus.NOT_FOUND);
        }

        Path filePath;
        try {
            filePath = Paths.get(uploadsDir, "chat", String.valueOf(connectionId), fileName).normalize();
            Path root = Paths.get(uploadsDir, "chat", String.valueOf(connectionId)).toAbsolutePath().normalize();
            if (!filePath.toAbsolutePath().normalize().startsWith(root) || !Files.exists(filePath)) {
                throw new ApiException("Attachment not found", HttpStatus.NOT_FOUND);
            }
            UrlResource resource = new UrlResource(filePath.toUri());
            MediaType mediaType = MediaType.APPLICATION_OCTET_STREAM;
            String contentType = Files.probeContentType(filePath);
            if (contentType != null) {
                mediaType = MediaType.parseMediaType(contentType);
            }
            return ResponseEntity.ok()
                    .contentType(mediaType)
                    .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + fileName + "\"")
                    .body(resource);
        } catch (IOException ex) {
            throw new ApiException("Could not read attachment", HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    @GetMapping(value = "/{connectionId}/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter stream(@PathVariable Long connectionId) {
        User me = CurrentUser.get();
        Connection conn = authorizedConnection(connectionId, me.getId());
        Long other = otherParty(conn, me.getId());

        SseEmitter emitter = chatEventService.subscribe(connectionId, me.getId());
        emitter.onCompletion(() ->
                chatEventService.sendTo(connectionId, other, Map.of("type", "presence", "userId", me.getId(), "online", false)));
        emitter.onTimeout(() ->
                chatEventService.sendTo(connectionId, other, Map.of("type", "presence", "userId", me.getId(), "online", false)));

        try {
            emitter.send(SseEmitter.event().data(objectMapper.writeValueAsString(Map.of(
                    "type", "connected",
                    "connectionId", connectionId,
                    "otherUserId", other,
                    "otherOnline", chatEventService.isOnline(connectionId, other)))));
        } catch (IOException ignored) {
        }
        chatEventService.sendTo(connectionId, other,
                Map.of("type", "presence", "userId", me.getId(), "online", true));
        return emitter;
    }

    @GetMapping("/{connectionId}/presence")
    public Map<String, Object> presence(@PathVariable Long connectionId) {
        User me = CurrentUser.get();
        Connection conn = authorizedConnection(connectionId, me.getId());
        Long other = otherParty(conn, me.getId());
        return Map.of("online", chatEventService.isOnline(connectionId, other));
    }

    private void applyReply(Message msg, Object replyToMessageId) {
        if (replyToMessageId == null) {
            return;
        }
        Long replyId;
        try {
            replyId = Long.valueOf(replyToMessageId.toString());
        } catch (NumberFormatException ex) {
            throw new ApiException("Invalid reply reference", HttpStatus.BAD_REQUEST);
        }
        Message target = messageRepository.findByIdAndConnectionId(replyId, msg.getConnectionId())
                .orElseThrow(() -> new ApiException("Replying message not found", HttpStatus.BAD_REQUEST));
        if (!target.isDeleted()) {
            msg.setReplyToMessageId(target.getId());
        }
    }

    private void notifyReceiver(Long receiverId, User sender, Long connectionId) {
        try {
            notificationService.createNotification(receiverId, NotificationType.MESSAGE,
                    "New Message", "You have a new message from " + sender.getDisplayName(),
                    connectionId, NotificationAction.chat(connectionId));
        } catch (Exception ignored) {
        }
    }

    /**
     * Free-message allowance notifications. Consumes the ACTUAL allowance state
     * returned by {@code MessageAllowanceService.consumeOne} (no second
     * counter). Exactly one notice exists: the limit-reached one, fired the
     * moment the day's tenth free message succeeds — the member is never warned
     * before the limit is actually hit. De-duplicated so retried requests cannot
     * stack duplicates, and it repeats naturally on each new UTC day.
     */
    private void notifyFreeAllowance(Long userId, int freeSent) {
        if (messageAllowanceService.hasQualifyingAccess(CurrentUser.get())) {
            return;
        }
        if (freeSent >= MessageAllowanceService.MAX_FREE_MESSAGES) {
            notificationService.createNotificationOnce(userId, NotificationType.MESSAGE_ALLOWANCE_REACHED,
                    "Free message limit reached",
                    MessageAllowanceService.UPGRADE_DIRECTIVE,
                    userId, "/subscription");
        }
    }

    private Map<String, Object> event(String type, Map<String, Object> message) {
        Map<String, Object> event = new LinkedHashMap<>();
        event.put("type", type);
        event.put("message", message);
        return event;
    }

    private void broadcastEvent(String type, Long connectionId, Long senderId, Long receiverId, Map<String, Object> message) {
        Map<String, Object> event = event(type, message);
        event.put("connectionId", connectionId);
        chatEventService.broadcast(connectionId, senderId, receiverId, event);
    }

    private Map<String, Object> toMessageMap(Message m, Long viewerId) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", m.getId());
        map.put("senderId", m.getSenderId());
        map.put("receiverId", m.getReceiverId());
        map.put("type", m.isDeleted() ? "TEXT" : m.getType().name());
        map.put("deleted", m.isDeleted());
        map.put("content", m.isDeleted() ? "" : m.getContent());
        map.put("attachmentUrl", m.isDeleted() ? null : m.getAttachmentUrl());
        map.put("attachmentName", m.isDeleted() ? null : m.getAttachmentName());
        map.put("attachmentSize", m.isDeleted() ? null : m.getAttachmentSize());
        map.put("attachmentMimeType", m.isDeleted() ? null : m.getAttachmentMimeType());
        map.put("createdAt", FMT.format(m.getCreatedAt()));
        map.put("readAt", m.getReadAt() != null ? FMT.format(m.getReadAt()) : null);
        map.put("editedAt", m.getEditedAt() != null ? FMT.format(m.getEditedAt()) : null);
        map.put("deletedAt", m.getDeletedAt() != null ? FMT.format(m.getDeletedAt()) : null);
        map.put("protectedMessage", m.isProtectedMessage());
        map.put("replyTo", replyToMap(m.getReplyToMessageId()));
        map.put("reactions", reactionsFor(m, viewerId));
        return map;
    }

    private List<Map<String, Object>> reactionsFor(Message m, Long viewerId) {
        Map<String, Integer> counts = new LinkedHashMap<>();
        Map<String, Boolean> mine = new HashMap<>();
        for (MessageReaction r : messageReactionRepository.findByMessageId(m.getId())) {
            counts.merge(r.getEmoji(), 1, Integer::sum);
            if (r.getUserId().equals(viewerId)) {
                mine.put(r.getEmoji(), true);
            }
        }
        List<Map<String, Object>> out = new ArrayList<>();
        counts.forEach((emoji, count) -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("emoji", emoji);
            row.put("count", count);
            row.put("me", Boolean.TRUE.equals(mine.get(emoji)));
            out.add(row);
        });
        return out;
    }

    private Map<String, Object> replyToMap(Long replyToMessageId) {
        if (replyToMessageId == null) {
            return null;
        }
        return messageRepository.findById(replyToMessageId).map(target -> {
            Map<String, Object> rep = new LinkedHashMap<>();
            rep.put("id", target.getId());
            rep.put("senderId", target.getSenderId());
            rep.put("type", target.getType().name());
            rep.put("protectedMessage", target.isProtectedMessage());
            // A protected body must not ride along in the quote strip. The flag
            // travels so the client can render the same blocked card the reader
            // has to reveal deliberately.
            rep.put("content", target.isDeleted()
                    ? "This message was deleted"
                    : target.isProtectedMessage() ? "" : truncate(target.getContent()));
            return rep;
        }).orElse(null);
    }

    /**
     * A one-line projection for surfaces that show a message without opening the
     * thread: the chat list and search results.
     *
     * <p>A protected body must never appear in either. The chat list is
     * rendered for every thread at once and search returns snippets, so both
     * would otherwise let a reader read the message without ever passing the
     * blocked card the sender intended them to pass. The flag is kept so the
     * client can label the row "Protected message" instead of showing nothing.
     */
    private Map<String, Object> toMessagePreview(Message m, Long viewerId) {
        Map<String, Object> map = toMessageMap(m, viewerId);
        if (m.isProtectedMessage()) {
            map.put("content", "");
            map.put("preview", "Protected message");
        }
        return map;
    }

    private String truncate(String text) {
        if (text == null) {
            return "";
        }
        return text.length() > 140 ? text.substring(0, 140) + "…" : text;
    }

    private Message.MessageType categoryOf(String contentType) {
        return AttachmentStorageService.categoryOf(contentType);
    }
}