package com.roadnet.dto;

import java.time.Instant;

/**
 * Read-only Gmail inbox message summary returned to admins. Never contains
 * tokens, credentials, or message bodies - only metadata headers + snippet.
 */
public record GmailMessageSummary(
        String id,
        String subject,
        String from,
        String to,
        String date,
        String snippet,
        boolean unread,
        Instant receivedAt) {
}