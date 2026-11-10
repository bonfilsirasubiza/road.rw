package com.roadnet.service;

/**
 * Attachment size rules for chat.
 *
 * <p>Three tiers, in order:
 * <ol>
 *   <li>{@code <= 20MB} — sent as-is.</li>
 *   <li>{@code > 20MB and <= HARD_MAX} — packaged into a single-entry ZIP and
 *       delivered as that archive, so a large file still completes in one
 *       message instead of failing silently. The client is told
 *       {@code attachmentCompressed} so it can say so out loud.</li>
 *   <li>{@code > HARD_MAX} — refused. The request would not fit either way, so
 *       compressing it is pointless work.</li>
 * </ol>
 *
 * <p>The ZIP is also re-checked after it is written: a 95MB already-compressed
 * video wraps to ~95MB, and shipping a "compressed" file that is still over the
 * ceiling would only fail on the receiver's side.
 *
 * <p>HARD_MAX is configurable because storage and proxy limits differ per
 * deployment. Override with the env var {@code ROADNET_ATTACHMENT_HARD_MAX_MB}
 * (or the system property {@code roadnet.attachment.hard-max-mb}). It is read
 * once at class-load: changing it needs a restart, which is deliberate — a limit
 * that could move mid-request is a limit that can be raced.
 */
public final class AttachmentPolicy {

    /** Files up to this size are sent as-is. */
    public static final long MAX_ATTACHMENT_BYTES = 20L * 1024 * 1024;

    /** Default hard ceiling when nothing is configured. */
    public static final long DEFAULT_HARD_MAX_BYTES = 100L * 1024 * 1024;

    /**
     * Hard upload ceiling in bytes.
     *
     * <p>Not final on purpose: {@link AttachmentLimitsInitializer} sets it from
     * configuration during startup, so the Spring property and the policy can
     * never disagree. Reads happen inside request handling rather than in a static
     * initialiser, so by the time anything can observe it the value is the
     * configured one.
     */
    private static volatile long hardMaxBytes = resolveFromEnvironment();

    /** Applied once by the Spring context. Never below the as-is threshold. */
    public static void configureHardMaxBytes(long bytes) {
        if (bytes > 0) {
            hardMaxBytes = Math.max(bytes, MAX_ATTACHMENT_BYTES);
        }
    }

    private static long resolveFromEnvironment() {
        String raw = firstNonBlank(
                System.getProperty("roadnet.attachment.hard-max-mb"),
                System.getenv("ROADNET_ATTACHMENT_HARD_MAX_MB"));
        if (raw == null) {
            return DEFAULT_HARD_MAX_BYTES;
        }
        try {
            long mb = Long.parseLong(raw.trim());
            if (mb <= 0) {
                return DEFAULT_HARD_MAX_BYTES;
            }
            // Never below the as-is threshold: a hard cap under 20MB would make
            // tier 2 unreachable and the policy self-contradictory.
            return Math.max(mb * 1024 * 1024, MAX_ATTACHMENT_BYTES);
        } catch (NumberFormatException ex) {
            return DEFAULT_HARD_MAX_BYTES;
        }
    }

    private AttachmentPolicy() {
    }

    private static String firstNonBlank(String... values) {
        for (String value : values) {
            if (value != null && !value.isBlank()) {
                return value;
            }
        }
        return null;
    }

    /** True when the file must be zipped rather than sent as-is. */
    public static boolean needsCompression(long size) {
        return size > MAX_ATTACHMENT_BYTES;
    }

    /** True when the size is refused outright, before any compression attempt. */
    public static boolean exceedsHardLimit(long size) {
        return size > hardMaxBytes;
    }

    /**
     * True when the archive we produced is still too big to deliver — the case
     * where the content was already compressed, so wrapping it gained nothing.
     */
    public static boolean archiveStillTooLarge(long archiveSize) {
        return archiveSize > hardMaxBytes;
    }

    /** The configured hard ceiling, in bytes. */
    public static long hardMaxBytes() {
        return hardMaxBytes;
    }

    public static String megabytes(long bytes) {
        long mb = bytes / (1024 * 1024);
        return mb <= 0 ? (bytes / 1024) + "KB" : mb + "MB";
    }
}