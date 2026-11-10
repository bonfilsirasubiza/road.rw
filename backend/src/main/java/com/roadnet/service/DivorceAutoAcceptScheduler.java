package com.roadnet.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Accepts divorce requests nobody answered in time.
 *
 * <p>Runs hourly (overridable with {@code roadnet.divorce.auto-accept-cron}).
 * It is a consequential, unattended state change, so it never lets an exception
 * kill the scheduling thread, is written to be idempotent (a resolved request is
 * no longer {@code PENDING}, so it is never picked up twice), and logs every
 * connection it ends.
 */
@Component
public class DivorceAutoAcceptScheduler {

    private static final Logger log = LoggerFactory.getLogger(DivorceAutoAcceptScheduler.class);

    private final DivorceService divorceService;

    public DivorceAutoAcceptScheduler(DivorceService divorceService) {
        this.divorceService = divorceService;
    }

    /**
     * @return how many connections this pass ended, so a manual run can report
     *         it. Spring ignores the return value on the scheduled path.
     */
    @Scheduled(cron = "${roadnet.divorce.auto-accept-cron:0 10 * * * *}")
    public int sweepExpiredRequests() {
        int dissolved = 0;
        try {
            dissolved = divorceService.autoAcceptExpired();
        } catch (Exception ex) {
            log.warn("Divorce auto-accept sweep failed: {}", ex.getMessage());
            return 0;
        }
        if (dissolved > 0) {
            log.info("Divorce auto-accept sweep dissolved {} connection(s)", dissolved);
        }
        return dissolved;
    }
}
