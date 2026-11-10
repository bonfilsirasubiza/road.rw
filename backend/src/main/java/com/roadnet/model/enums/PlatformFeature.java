package com.roadnet.model.enums;

/**
 * The commercial features gated by {@link com.roadnet.service.PlanAccessService}.
 *
 * <p>The wire names are the enum constant names: the API ships
 * {@code {"chat_unlimited": false, ...}} keyed by these, and the client reads
 * the same keys, so the UI can never disagree with the server about what a plan
 * unlocks.
 */
public enum PlatformFeature {

    /** No cap on text messages (free tier is limited to 10 per 24h window). */
    CHAT_UNLIMITED,

    /** Voice and video calls. */
    VOICE_VIDEO,

    /** Upload/send files in chat. */
    FILE_SHARE,

    /** Act as a Road Manager for other people's profiles. Platinum only. */
    ROAD_MANAGER,

    /** Road Passport travel feature. */
    PASSPORT,

    /** Edit landing page content. Role-gated, not plan-gated. */
    CONTENT_MANAGEMENT,

    /** Reach the staff/admin back office at all. Role-gated. */
    ADMIN_PANEL;

    /** Lower-cased wire key, e.g. {@code chat_unlimited}. */
    public String wire() {
        return name().toLowerCase();
    }
}