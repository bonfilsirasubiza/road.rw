package com.roadnet.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Purges expired stories every minute.
 *
 * <p>Stories have a natural 24h {@code expires_at} and an optional paid
 * extension that pushes {@code active_until} forward. Anything whose
 * {@code active_until} has passed is dropped from the carousel and its storage
 * is cleaned up here. The sweep is idempotent: stories already removed by an
 * earlier run are simply not found.
 */
@Component
public class StoryExpiryScheduler {

    private static final Logger log = LoggerFactory.getLogger(StoryExpiryScheduler.class);

    private final StoryService storyService;

    public StoryExpiryScheduler(StoryService storyService) {
        this.storyService = storyService;
    }

    /**
     * Runs every 60 seconds (overridable with {@code roadnet.story.expiry-cron}).
     */
    @Scheduled(cron = "${roadnet.story.expiry-cron:0 * * * * *}")
    public int purgeExpiredStories() {
        int gone;
        try {
            gone = storyService.purgeExpired();
        } catch (Exception ex) {
            log.warn("Story expiry sweep failed: {}", ex.getMessage());
            return 0;
        }
        if (gone > 0) {
            log.info("Story expiry sweep removed {} expired story(ies)", gone);
        }
        return gone;
    }
}
