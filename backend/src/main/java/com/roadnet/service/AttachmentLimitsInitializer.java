package com.roadnet.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Pushes the configured upload ceiling into {@link AttachmentPolicy}.
 *
 * <p>{@code AttachmentPolicy} is used from static helpers deep in the storage
 * path, so it cannot take the value through its constructor. Without this bean
 * the policy would have to re-read the environment itself, and the two would
 * drift: {@code spring.servlet.multipart.max-file-size} is resolved by Spring
 * while the policy is not, so a deployment that raised {@code ATTACHMENT_HARD_MAX_MB}
 * would accept a body the policy then refused (or worse, the reverse).
 *
 * <p>One property, {@code roadnet.attachments.hard-max-mb}, feeds both, and it is
 * applied once during startup so the limit cannot move under a request.
 */
@Component
public class AttachmentLimitsInitializer {

    public AttachmentLimitsInitializer(
            @Value("${roadnet.attachments.hard-max-mb:100}") long hardMaxMegabytes) {
        AttachmentPolicy.configureHardMaxBytes(hardMaxMegabytes * 1024L * 1024L);
    }
}