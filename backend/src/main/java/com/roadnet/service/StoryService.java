package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.Story;
import com.roadnet.model.StoryReaction;
import com.roadnet.model.StoryView;
import com.roadnet.model.User;
import com.roadnet.model.enums.StoryMediaType;
import com.roadnet.model.enums.SubscriptionTier;
import com.roadnet.model.StoryReaction;
import com.roadnet.model.StoryView;
import com.roadnet.repository.StoryReactionRepository;
import com.roadnet.repository.StoryRepository;
import com.roadnet.repository.StoryViewRepository;
import com.roadnet.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Ephemeral member stories: 24h media that is separate from the 7-day moments
 * feed. A story is created with a natural 24h expiry; only a paid subscriber
 * can extend it past that, and an unmodified story simply drops out of the
 * carousel once {@code active_until} passes. Extensions return HTTP 402 so the
 * client can raise its paywall instead of silently failing.
 */
@Service
public class StoryService {

    static final int STORY_HOURS = 24;

    private final StoryRepository stories;
    private final UserRepository userRepository;
    private final StoryViewRepository storyViews;
    private final StoryReactionRepository storyReactions;
    private final PlanPermissionService planPermissions;
    private final TickService ticks;

    public StoryService(StoryRepository stories, UserRepository userRepository,
                        StoryViewRepository storyViews, StoryReactionRepository storyReactions,
                        PlanPermissionService planPermissions, TickService ticks) {
        this.stories = stories;
        this.userRepository = userRepository;
        this.storyViews = storyViews;
        this.storyReactions = storyReactions;
        this.planPermissions = planPermissions;
        this.ticks = ticks;
    }

    @Transactional
    public Map<String, Object> create(Long authorId, String mediaUrl, StoryMediaType mediaType,
                                      String caption, String musicTrack) {
        return create(authorId, mediaUrl, mediaType, caption, musicTrack, 1, "public");
    }

    /**
     * Publish a story with a plan-checked duration. The requested duration is
     * validated against `plan_permissions`; a free member keeps the natural 24h
     * story while a paid plan can choose a longer life.
     */
    @Transactional
    public Map<String, Object> create(Long authorId, String mediaUrl, StoryMediaType mediaType,
                                      String caption, String musicTrack, int requestedDays,
                                      String visibility) {
        if (mediaUrl == null || mediaUrl.isBlank()) {
            throw new ApiException("Story media is required", HttpStatus.BAD_REQUEST);
        }
        boolean withMusic = musicTrack != null && !musicTrack.isBlank();
        planPermissions.assertCanCreateStory(authorId, Math.max(requestedDays, 1), withMusic);
        int days = Math.min(Math.max(requestedDays, 1), planPermissions.maxDurationDays(authorId));
        LocalDateTime now = LocalDateTime.now();

        Story s = new Story();
        s.setAuthorId(authorId);
        s.setMediaUrl(mediaUrl);
        s.setMediaType(mediaType == null ? StoryMediaType.IMAGE : mediaType);
        s.setCaption(caption);
        s.setMusicTrack(musicTrack);
        s.setDurationDays(days);
        s.setVisibility(visibility == null || visibility.isBlank() ? "public" : visibility);
        s.setHasMusic(withMusic);
        s.setCreatedAt(now);
        s.setExpiresAt(now.plusHours((long) STORY_HOURS * days));
        s.setActiveUntil(s.getExpiresAt());
        stories.save(s);
        return row(s, authorId);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> active(Long currentUserId) {
        List<Map<String, Object>> out = new ArrayList<>();
        for (Story s : stories.findByActiveUntilAfterOrderByCreatedAtDesc(LocalDateTime.now())) {
            out.add(row(s, currentUserId));
        }
        return out;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> myStory(Long authorId) {
        return stories.findFirstByAuthorIdOrderByCreatedAtDesc(authorId)
                .filter(s -> s.getActiveUntil().isAfter(LocalDateTime.now()))
                .map(s -> row(s, authorId))
                .orElse(null);
    }

    @Transactional
    public Map<String, Object> extend(Long storyId, Long userId) {
        Story s = stories.findById(storyId)
                .orElseThrow(() -> new ApiException("Story not found", HttpStatus.NOT_FOUND));
        if (!s.getAuthorId().equals(userId)) {
            throw new ApiException("You can only extend your own story", HttpStatus.FORBIDDEN);
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException("Member not found", HttpStatus.NOT_FOUND));
        SubscriptionTier tier = user.getSubscriptionTier();
        if (tier == null || tier == SubscriptionTier.FREE) {
            throw new ApiException("Extending a story past 24 hours needs a paid subscription.",
                    HttpStatus.PAYMENT_REQUIRED);
        }
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime base = s.getActiveUntil().isAfter(now) ? s.getActiveUntil() : now;
        s.setActiveUntil(base.plusHours(STORY_HOURS));
        stories.save(s);
        return row(s, userId);
    }

    @Transactional
    public void delete(Long storyId, Long userId) {
        Story s = stories.findById(storyId)
                .orElseThrow(() -> new ApiException("Story not found", HttpStatus.NOT_FOUND));
        if (!s.getAuthorId().equals(userId)) {
            throw new ApiException("You can only delete your own story", HttpStatus.FORBIDDEN);
        }
        stories.delete(s);
    }

    /** Remove stories whose effective life is over. Returns how many were purged. */
    @Transactional
    public int purgeExpired() {
        List<Story> gone = stories.deleteByActiveUntilBefore(LocalDateTime.now());
        return gone.size();
    }

    private Map<String, Object> reactionSummary(Long storyId, Long currentUserId) {
        List<StoryReaction> reactions = storyReactions.findByStoryId(storyId);
        Map<String, Long> counts = reactions.stream()
                .collect(Collectors.groupingBy(StoryReaction::getEmoji, Collectors.counting()));
        String myReaction = reactions.stream()
                .filter(r -> currentUserId != null && currentUserId.equals(r.getUserId()))
                .map(StoryReaction::getEmoji)
                .findFirst()
                .orElse(null);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("reactions", counts);
        out.put("reactionCount", reactions.size());
        out.put("myReaction", myReaction);
        return out;
    }

    private Map<String, Object> row(Story s, Long currentUserId) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", s.getId());
        m.put("authorId", s.getAuthorId());
        m.put("mediaUrl", s.getMediaUrl());
        m.put("mediaType", s.getMediaType() == null ? "IMAGE" : s.getMediaType().name());
        m.put("caption", s.getCaption());
        m.put("musicTrack", s.getMusicTrack());
        m.put("createdAt", s.getCreatedAt());
        m.put("expiresAt", s.getExpiresAt());
        m.put("activeUntil", s.getActiveUntil());
        m.put("durationDays", s.getDurationDays() == null ? 1 : s.getDurationDays());
        m.put("visibility", s.getVisibility());
        m.put("hasMusic", Boolean.TRUE.equals(s.getHasMusic()));
        m.put("extended", s.getActiveUntil().isAfter(s.getExpiresAt()));
        m.put("own", currentUserId != null && currentUserId.equals(s.getAuthorId()));
        if (currentUserId != null) {
            m.put("viewed", storyViews.existsByStoryIdAndViewerId(s.getId(), currentUserId));
        } else {
            m.put("viewed", false);
        }
        m.put("viewCount", storyViews.countByStoryId(s.getId()));
        m.putAll(reactionSummary(s.getId(), currentUserId));
        return m;
    }

    @Transactional
    public Map<String, Object> markViewed(Long storyId, Long viewerId) {
        if (storyId == null || viewerId == null) {
            return Map.of();
        }
        Story s = stories.findById(storyId)
                .orElseThrow(() -> new ApiException("Story not found", HttpStatus.NOT_FOUND));
        if (!s.getActiveUntil().isAfter(LocalDateTime.now())) {
            throw new ApiException("Story expired", HttpStatus.GONE);
        }
        if (!storyViews.existsByStoryIdAndViewerId(storyId, viewerId)) {
            storyViews.save(new StoryView(storyId, viewerId));
        }
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("viewCount", storyViews.countByStoryId(storyId));
        out.put("viewed", true);
        return out;
    }

    @Transactional
    public Map<String, Object> react(Long storyId, Long userId, String emoji) {
        if (storyId == null || userId == null || emoji == null || emoji.isBlank()) {
            throw new ApiException("Emoji is required", HttpStatus.BAD_REQUEST);
        }
        String e = emoji.trim();
        if (e.length() > 16) {
            throw new ApiException("Invalid reaction", HttpStatus.BAD_REQUEST);
        }
        Story s = stories.findById(storyId)
                .orElseThrow(() -> new ApiException("Story not found", HttpStatus.NOT_FOUND));
        if (!s.getActiveUntil().isAfter(LocalDateTime.now())) {
            throw new ApiException("Story expired", HttpStatus.GONE);
        }
        storyReactions.findByStoryIdAndUserId(storyId, userId)
                .ifPresentOrElse(r -> {
                    if (r.getEmoji().equals(e)) {
                        storyReactions.delete(r);
                    } else {
                        r.setEmoji(e);
                        storyReactions.save(r);
                    }
                }, () -> storyReactions.save(new StoryReaction(storyId, userId, e)));
        ticks.record(userId, s.getAuthorId(), "REACTION", "STORY", storyId);
        return reactionSummary(storyId, userId);
    }

    @Transactional
    public void removeReaction(Long storyId, Long userId) {
        storyReactions.findByStoryIdAndUserId(storyId, userId).ifPresent(storyReactions::delete);
    }
}
