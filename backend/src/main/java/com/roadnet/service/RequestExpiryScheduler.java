package com.roadnet.service;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Hourly sweep for unanswered introductions and friend requests.
 *
 * <p>The lazy sweep in {@link RequestExpiryService} keeps the UI correct between
 * runs; this job exists so members who leave the page open still see their
 * "waiting for confirmation" badges clear on schedule, and so the counters
 * reported to the client are accurate without a write path.
 */
@Component
public class RequestExpiryScheduler {

    private final RequestExpiryService requestExpiryService;

    public RequestExpiryScheduler(RequestExpiryService requestExpiryService) {
        this.requestExpiryService = requestExpiryService;
    }

    @Scheduled(cron = "${roadnet.requests.expiry-cron:0 0 * * * *}")
    public void sweepExpiredRequests() {
        try {
            requestExpiryService.sweep();
        } catch (RuntimeException e) {
            // Never let a scheduled sweep kill the scheduler thread; the lazy
            // sweep on read still guarantees correctness for the next viewer.
            org.slf4j.LoggerFactory.getLogger(RequestExpiryScheduler.class)
                    .warn("Request expiry sweep failed", e);
        }
    }
}
