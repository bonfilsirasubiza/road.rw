package com.roadnet.model.enums;

/**
 * Every gated capability in chat, with whether the FREE plan includes it.
 *
 * <p>The matrix is the single source of truth for both the server-side guard
 * ({@code ChatEntitlementService.require}) and the client-side rendering
 * ({@code GET /api/chat/entitlements}). Keeping one list prevents the two from
 * drifting, which is how users end up able to press a button that the server
 * then refuses.
 */
public enum ChatFeature {

    /** Plain text. Free, but capped at 10 messages per 24h by the allowance service. */
    TEXT_MESSAGE(true),
    /** "X is typing…" indicator. Free. */
    TYPING_INDICATOR(true),
    /** Delivered/read ticks. Free — they are part of a safe conversation. */
    READ_RECEIPTS(true),
    /** Removing your own message. Free. */
    DELETE_MESSAGE(true),
    /**
     * Marking a message as protected. Free on purpose: withholding a copy of a
     * sensitive message is a safety control, not a premium extra, so gating it
     * would leave exactly the members who need it least able to use it.
     */
    PROTECTED_MESSAGE(true),

    /**
     * Everything below is Gold and above.
     *
     * <p>Free is text only. Voice notes and audio files used to be free; they
     * are gated with the rest of the attachments so "free means text" is a rule
     * a member can predict, and so the free cap cannot be sidestepped by
     * recording instead of typing.
     */
    VOICE_MESSAGE(false),
    AUDIO_ATTACHMENT(false),
    IMAGE_ATTACHMENT(false),
    VIDEO_ATTACHMENT(false),
    DOCUMENT_ATTACHMENT(false),
    FILE_SHARE(false),
    VOICE_CALL(false),
    VIDEO_CALL(false),
    EDIT_MESSAGE(false),
    REACTIONS(false),
    MESSAGE_FORWARD(false);

    private final boolean freeAllowed;

    ChatFeature(boolean freeAllowed) {
        this.freeAllowed = freeAllowed;
    }

    public boolean isFreeAllowed() {
        return freeAllowed;
    }
}
