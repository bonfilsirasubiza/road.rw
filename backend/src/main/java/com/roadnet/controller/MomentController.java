package com.roadnet.controller;

import com.roadnet.exception.ApiException;
import com.roadnet.model.Moment;
import com.roadnet.model.MomentComment;
import com.roadnet.model.MomentReaction;
import com.roadnet.model.User;
import com.roadnet.model.enums.NotificationType;
import com.roadnet.repository.MomentCommentRepository;
import com.roadnet.repository.MomentReactionRepository;
import com.roadnet.repository.MomentRepository;
import com.roadnet.repository.UserRepository;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.NotificationAction;
import com.roadnet.service.NotificationService;
import com.roadnet.service.TickService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.io.File;
import java.io.IOException;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/moments")
public class MomentController {

    private final MomentRepository momentRepository;
    private final MomentCommentRepository commentRepository;
    private final MomentReactionRepository reactionRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final TickService ticks;

    private static final DateTimeFormatter FMT = DateTimeFormatter.ISO_LOCAL_DATE_TIME;

    public MomentController(MomentRepository momentRepository,
                            MomentCommentRepository commentRepository,
                            MomentReactionRepository reactionRepository,
                            UserRepository userRepository,
                            NotificationService notificationService,
                            TickService ticks) {
        this.momentRepository = momentRepository;
        this.commentRepository = commentRepository;
        this.reactionRepository = reactionRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
        this.ticks = ticks;
    }

    private Map<String, Object> authorSummary(Long userId) {
        Map<String, Object> a = new HashMap<>();
        userRepository.findById(userId).ifPresent(u -> {
            User viewer = CurrentUser.get();
            boolean showPhoto = !u.shouldHidePhotos()
                    || (viewer != null && viewer.getId().equals(u.getId()));
            a.put("id", u.getId());
            a.put("displayName", u.getDisplayName());
            a.put("profileImage", showPhoto ? u.getProfileImage() : null);
            a.put("username", u.getUsername());
        });
        if (a.isEmpty()) {
            a.put("id", userId);
            a.put("displayName", "Unknown");
            a.put("profileImage", null);
        }
        return a;
    }

    @GetMapping
    public Map<String, Object> feed() {
        User me = CurrentUser.get();
        List<Moment> moments = momentRepository.findAllByOrderByCreatedAtDesc();
        List<Map<String, Object>> list = new ArrayList<>();
        for (Moment m : moments) {
            List<MomentComment> comments = commentRepository.findByMomentIdOrderByCreatedAtAsc(m.getId());
            List<MomentReaction> reactions = reactionRepository.findByMomentId(m.getId());

            Map<String, Object> item = new HashMap<>();
            item.put("id", m.getId());
            item.put("content", m.getContent());
            item.put("imageUrl", m.getImageUrl());
            item.put("createdAt", FMT.format(m.getCreatedAt()));
            item.put("isMine", m.getAuthorId().equals(me.getId()));
            item.put("author", authorSummary(m.getAuthorId()));

            Map<String, Long> reactionCounts = reactions.stream()
                    .collect(Collectors.groupingBy(MomentReaction::getEmoji, Collectors.counting()));
            item.put("reactions", reactionCounts);
            item.put("reactionCount", reactionCounts.values().stream().mapToLong(Long::longValue).sum());
            item.put("myReaction", reactions.stream()
                    .filter(r -> r.getUserId().equals(me.getId()))
                    .map(MomentReaction::getEmoji)
                    .findFirst().orElse(null));

            List<Map<String, Object>> commentList = new ArrayList<>();
            for (MomentComment c : comments) {
                Map<String, Object> cm = new HashMap<>();
                cm.put("id", c.getId());
                cm.put("author", authorSummary(c.getAuthorId()));
                cm.put("comment", c.getComment());
                cm.put("createdAt", FMT.format(c.getCreatedAt()));
                commentList.add(cm);
            }
            item.put("comments", commentList);
            list.add(item);
        }
        Map<String, Object> result = new HashMap<>();
        result.put("moments", list);
        return result;
    }

    @PostMapping
    public Map<String, Object> create(@RequestBody Map<String, String> body) {
        User me = CurrentUser.get();
        String content = body.get("content");
        if (content == null || content.isBlank()) {
            throw new ApiException("Moment content is required", HttpStatus.BAD_REQUEST);
        }
        content = content.trim();
        if (content.length() > 2000) {
            throw new ApiException("Moment is too long", HttpStatus.BAD_REQUEST);
        }
        Moment moment = new Moment(me.getId(), content);
        moment.setImageUrl(blankToNull(body.get("imageUrl")));
        momentRepository.save(moment);

        Map<String, Object> item = new HashMap<>();
        item.put("id", moment.getId());
        item.put("content", moment.getContent());
        item.put("imageUrl", moment.getImageUrl());
        item.put("createdAt", FMT.format(moment.getCreatedAt()));
        item.put("isMine", true);
        item.put("author", authorSummary(me.getId()));
        item.put("reactions", new HashMap<String, Long>());
        item.put("reactionCount", 0L);
        item.put("myReaction", null);
        item.put("comments", new ArrayList<>());
        return item;
    }

    @DeleteMapping("/{id}")
    public Map<String, Object> delete(@PathVariable Long id) {
        User me = CurrentUser.get();
        Moment moment = momentRepository.findById(id)
                .orElseThrow(() -> new ApiException("Moment not found", HttpStatus.NOT_FOUND));
        if (!moment.getAuthorId().equals(me.getId())) {
            throw new ApiException("You can only delete your own moments", HttpStatus.FORBIDDEN);
        }
        commentRepository.deleteAll(commentRepository.findByMomentIdOrderByCreatedAtAsc(id));
        reactionRepository.deleteAll(reactionRepository.findByMomentId(id));
        momentRepository.delete(moment);
        Map<String, Object> r = new HashMap<>();
        r.put("deleted", true);
        return r;
    }

    @PostMapping("/{id}/react")
    public Map<String, Object> react(@PathVariable Long id, @RequestBody Map<String, String> body) {
        User me = CurrentUser.get();
        Moment moment = momentRepository.findById(id)
                .orElseThrow(() -> new ApiException("Moment not found", HttpStatus.NOT_FOUND));
        String emoji = body.get("emoji");
        if (emoji == null || emoji.isBlank()) {
            throw new ApiException("Reaction emoji is required", HttpStatus.BAD_REQUEST);
        }
        emoji = emoji.trim();
        if (emoji.length() > 16) {
            throw new ApiException("Invalid reaction", HttpStatus.BAD_REQUEST);
        }
        boolean existing = reactionRepository.existsByMomentIdAndUserId(id, me.getId());
        if (existing) {
            MomentReaction reaction = reactionRepository.findByMomentIdAndUserId(id, me.getId()).orElseThrow();
            reaction.setEmoji(emoji);
            reactionRepository.save(reaction);
        } else {
            reactionRepository.save(new MomentReaction(id, me.getId(), emoji));
            if (!moment.getAuthorId().equals(me.getId())) {
                try {
                    notificationService.createNotification(moment.getAuthorId(), NotificationType.MOMENT_REACTION,
                            "New Reaction", me.getDisplayName() + " reacted to your moment", moment.getId(),
                            NotificationAction.moment(moment.getId()));
                } catch (Exception ignored) {
                }
            }
        }
        Map<String, Object> r = new HashMap<>();
        r.put("reacted", true);
        r.put("emoji", emoji);
        return r;
    }

    @DeleteMapping("/{id}/react")
    public Map<String, Object> unreact(@PathVariable Long id) {
        User me = CurrentUser.get();
        reactionRepository.findByMomentIdAndUserId(id, me.getId()).ifPresent(reactionRepository::delete);
        Map<String, Object> r = new HashMap<>();
        r.put("reacted", false);
        return r;
    }

    @PostMapping("/{id}/comments")
    public Map<String, Object> comment(@PathVariable Long id, @RequestBody Map<String, String> body) {
        User me = CurrentUser.get();
        Moment moment = momentRepository.findById(id)
                .orElseThrow(() -> new ApiException("Moment not found", HttpStatus.NOT_FOUND));
        String comment = body.get("comment");
        if (comment == null || comment.isBlank()) {
            throw new ApiException("Comment is required", HttpStatus.BAD_REQUEST);
        }
        comment = comment.trim();
        if (comment.length() > 500) {
            throw new ApiException("Comment is too long", HttpStatus.BAD_REQUEST);
        }
        MomentComment saved = commentRepository.save(new MomentComment(id, me.getId(), comment));
        if (!moment.getAuthorId().equals(me.getId())) {
            ticks.record(me.getId(), moment.getAuthorId(), "COMMENT", "MOMENT", moment.getId());
            try {
                notificationService.createNotification(moment.getAuthorId(), NotificationType.MOMENT_COMMENT,
                        "New Comment", me.getDisplayName() + " commented on your moment", moment.getId(),
                        NotificationAction.moment(moment.getId()));
            } catch (Exception ignored) {
            }
        }
        Map<String, Object> cm = new HashMap<>();
        cm.put("id", saved.getId());
        cm.put("author", authorSummary(me.getId()));
        cm.put("comment", saved.getComment());
        cm.put("createdAt", FMT.format(saved.getCreatedAt()));
        return cm;
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
