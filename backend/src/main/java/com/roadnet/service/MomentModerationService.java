package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.ContentFlag;
import com.roadnet.model.Moment;
import com.roadnet.model.MomentComment;
import com.roadnet.model.MomentReaction;
import com.roadnet.model.User;
import com.roadnet.model.enums.ContentFlagStatus;
import com.roadnet.repository.ContentFlagRepository;
import com.roadnet.repository.MomentCommentRepository;
import com.roadnet.repository.MomentReactionRepository;
import com.roadnet.repository.MomentRepository;
import com.roadnet.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicLong;

@Service
public class MomentModerationService {

    private final UserRepository userRepository;
    private final MomentRepository momentRepository;
    private final MomentCommentRepository commentRepository;
    private final MomentReactionRepository reactionRepository;
    private final ContentFlagRepository contentFlagRepository;
    private final AuditService auditService;

    public MomentModerationService(UserRepository userRepository,
                                   MomentRepository momentRepository,
                                   MomentCommentRepository commentRepository,
                                   MomentReactionRepository reactionRepository,
                                   ContentFlagRepository contentFlagRepository,
                                   AuditService auditService) {
        this.userRepository = userRepository;
        this.momentRepository = momentRepository;
        this.commentRepository = commentRepository;
        this.reactionRepository = reactionRepository;
        this.contentFlagRepository = contentFlagRepository;
        this.auditService = auditService;
    }

    // ---- Queue (type: new = all moments, reported = moments with open content flags) ----

    @Transactional(readOnly = true)
    public List<Map<String, Object>> queue(String type) {
        List<Moment> moments;
        if ("reported".equalsIgnoreCase(type)) {
            List<Long> flaggedIds = contentFlagRepository.findByStatusOrderByCreatedAtDesc(ContentFlagStatus.OPEN).stream()
                    .filter(f -> "MOMENT".equalsIgnoreCase(f.getEntityType()))
                    .map(ContentFlag::getEntityId)
                    .toList();
            moments = momentRepository.findAllByOrderByCreatedAtDesc().stream()
                    .filter(m -> flaggedIds.contains(m.getId()))
                    .toList();
        } else {
            moments = momentRepository.findAllByOrderByCreatedAtDesc();
        }
        return moments.stream().map(this::momentRow).toList();
    }

    private Map<String, Object> momentRow(Moment m) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", m.getId());
        row.put("userId", m.getAuthorId());
        row.put("userName", name(m.getAuthorId()));
        row.put("text", m.getContent());
        row.put("mediaRefs", m.getImageUrl());
        row.put("createdAt", m.getCreatedAt());
        row.put("commentCount", commentRepository.findByMomentIdOrderByCreatedAtAsc(m.getId()).size());
        row.put("reactionCount", reactionRepository.findByMomentId(m.getId()).size());
        row.put("reactions", reactionsFor(m.getId()));
        return row;
    }

    private List<Map<String, Object>> reactionsFor(Long momentId) {
        return reactionRepository.findByMomentId(momentId).stream()
                .map(r -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("id", r.getId());
                    row.put("userId", r.getUserId());
                    row.put("emoji", r.getEmoji());
                    return row;
                })
                .toList();
    }

    // ---- Approve / Remove ----

    @Transactional
    public Map<String, Object> approve(Long adminId, Long momentId, String ip) {
        Moment m = momentRepository.findById(momentId)
                .orElseThrow(() -> new ApiException("Moment not found: " + momentId, HttpStatus.NOT_FOUND));
        auditService.record(adminId, "MOMENT_APPROVE", "MOMENT", String.valueOf(momentId), null, null, ip);
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", m.getId());
        row.put("status", "PUBLISHED");
        return row;
    }

    @Transactional
    public Map<String, Object> removeMoment(Long adminId, Long momentId, String reason, String ip) {
        Moment m = momentRepository.findById(momentId)
                .orElseThrow(() -> new ApiException("Moment not found: " + momentId, HttpStatus.NOT_FOUND));
        momentRepository.delete(m);
        String safeReason = reason != null ? reason : "";
        auditService.record(adminId, "MOMENT_REMOVE", "MOMENT", String.valueOf(momentId),
                null, Map.of("reason", safeReason), ip);
        return Map.of("action", "REMOVED", "id", String.valueOf(momentId), "reason", safeReason);
    }

    @Transactional
    public Map<String, Object> removeComment(Long adminId, Long commentId, String ip) {
        MomentComment c = commentRepository.findById(commentId)
                .orElseThrow(() -> new ApiException("Comment not found: " + commentId, HttpStatus.NOT_FOUND));
        commentRepository.delete(c);
        auditService.record(adminId, "MOMENT_COMMENT_REMOVE", "MOMENT_COMMENT", String.valueOf(commentId), null, null, ip);
        return Map.of("action", "REMOVED", "id", String.valueOf(commentId));
    }

    @Transactional
    public Map<String, Object> removeReaction(Long adminId, Long reactionId, String ip) {
        MomentReaction r = reactionRepository.findById(reactionId)
                .orElseThrow(() -> new ApiException("Reaction not found: " + reactionId, HttpStatus.NOT_FOUND));
        reactionRepository.delete(r);
        auditService.record(adminId, "MOMENT_REACTION_REMOVE", "MOMENT_REACTION", String.valueOf(reactionId), null, null, ip);
        return Map.of("action", "REMOVED", "id", String.valueOf(reactionId));
    }

    // ---- Trending ----

    @Transactional(readOnly = true)
    public List<Map<String, Object>> trending() {
        List<Moment> all = momentRepository.findAllByOrderByCreatedAtDesc();
        return all.stream()
                .map(this::withEngagement)
                .sorted((a, b) -> Long.compare((Long) b.get("engagement"), (Long) a.get("engagement")))
                .limit(8)
                .toList();
    }

    private Map<String, Object> withEngagement(Moment m) {
        Map<String, Object> row = momentRow(m);
        long engagement = commentRepository.findByMomentIdOrderByCreatedAtAsc(m.getId()).size()
                + reactionRepository.findByMomentId(m.getId()).size();
        row.put("engagement", engagement);
        return row;
    }

    // ---- Repeat offenders (users with multiple open flags on their moments) ----

    @Transactional(readOnly = true)
    public List<Map<String, Object>> repeatOffenders() {
        Map<Long, AtomicLong> counts = new LinkedHashMap<>();
        Map<Long, LocalDateTime> latest = new LinkedHashMap<>();
        for (ContentFlag f : contentFlagRepository.findByStatusOrderByCreatedAtDesc(ContentFlagStatus.OPEN)) {
            if (!"MOMENT".equalsIgnoreCase(f.getEntityType())) continue;
            momentRepository.findById(f.getEntityId()).ifPresent(m -> {
                counts.computeIfAbsent(m.getAuthorId(), k -> new AtomicLong()).incrementAndGet();
                latest.merge(m.getAuthorId(), f.getCreatedAt(), (a, b) -> a.isAfter(b) ? a : b);
            });
        }
        return counts.entrySet().stream()
                .filter(e -> e.getValue().get() >= 2)
                .map(e -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("userId", e.getKey());
                    row.put("userName", name(e.getKey()));
                    row.put("flaggedCount", e.getValue().get());
                    row.put("mostRecentFlag", latest.get(e.getKey()));
                    return row;
                })
                .sorted((a, b) -> Long.compare((Long) b.get("flaggedCount"), (Long) a.get("flaggedCount")))
                .toList();
    }

    // ---- Content flags queue ----

    @Transactional(readOnly = true)
    public List<Map<String, Object>> contentFlagQueue() {
        List<ContentFlag> flags = contentFlagRepository.findAllByOrderByCreatedAtDesc();
        return flags.stream().map(f -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", f.getId());
            row.put("entityType", f.getEntityType());
            row.put("entityId", f.getEntityId());
            row.put("flagReason", f.getFlagReason());
            row.put("status", f.getStatus().name());
            row.put("createdAt", f.getCreatedAt());
            row.put("preview", preview(f));
            return row;
        }).toList();
    }

    @Transactional
    public Map<String, Object> reviewContentFlag(Long adminId, Long flagId, boolean dismiss, String ip) {
        ContentFlag f = contentFlagRepository.findById(flagId)
                .orElseThrow(() -> new ApiException("Flag not found: " + flagId, HttpStatus.NOT_FOUND));
        ContentFlagStatus before = f.getStatus();
        f.setStatus(ContentFlagStatus.REVIEWED);
        f.setReviewedByAdminId(adminId);
        contentFlagRepository.save(f);
        auditService.record(adminId, dismiss ? "FLAG_DISMISS" : "FLAG_REVIEW", "CONTENT_FLAG",
                String.valueOf(flagId), Map.of("status", before.name()), Map.of("status", f.getStatus().name()), ip);
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", f.getId());
        row.put("status", f.getStatus().name());
        row.put("action", dismiss ? "DISMISSED" : "REVIEWED");
        return row;
    }

    private String preview(ContentFlag f) {
        if ("MOMENT".equalsIgnoreCase(f.getEntityType())) {
            return momentRepository.findById(f.getEntityId()).map(Moment::getContent)
                    .orElse("moment " + f.getEntityId());
        }
        if ("COMMENT".equalsIgnoreCase(f.getEntityType())) {
            return commentRepository.findById(f.getEntityId()).map(MomentComment::getComment)
                    .orElse("comment " + f.getEntityId());
        }
        return "entity " + f.getEntityId();
    }

    private String name(Long uid) {
        return userRepository.findById(uid).map(User::getDisplayName).orElse("User " + uid);
    }
}