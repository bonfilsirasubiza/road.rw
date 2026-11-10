package com.roadnet.exception;

/**
 * The stable contract between the API and the web client.
 *
 * <p>Both sides hard-code these strings, so they are part of the API: renaming
 * one silently breaks the upgrade modal or the limit countdown. Values are
 * UPPER_SNAKE_CASE and never change meaning once shipped.
 */
public final class ErrorCodes {

    /** Subscription tier is too low. Details carry {@code required: gold|platinum}. */
    public static final String PLAN_REQUIRED = "PLAN_REQUIRED";

    /** Role is too low (not a plan problem). */
    public static final String FORBIDDEN = "FORBIDDEN";
    /**
     * The session is valid but the account is still on a temporary password, so the
     * only thing it may do is discharge that obligation. Distinct from FORBIDDEN so
     * the client can redirect to the change screen instead of treating the session
     * as lost.
     */
    public static final String PASSWORD_CHANGE_REQUIRED = "PASSWORD_CHANGE_REQUIRED";

    /** Free-tier text message window exhausted. Details carry resetAt/remaining. */
    public static final String MESSAGE_LIMIT = "MESSAGE_LIMIT";

    /**
     * The member's own profile is missing something the requested action needs
     * (for example a date of birth before they may manage somebody). Details carry
     * {@code field} so the client can point at the right input.
     */
    public static final String PROFILE_INCOMPLETE = "PROFILE_INCOMPLETE";

    /** Email not verified yet; the member can continue using the app. */
    public static final String EMAIL_NOT_VERIFIED = "EMAIL_NOT_VERIFIED";

    /** Resend/attempt cooldown still running. Details carry {@code retryAfter}. */
    public static final String RETRY_AFTER = "RETRY_AFTER";

    /** A person with that email already exists; offer "send a request" instead. */
    public static final String EMAIL_EXISTS = "EMAIL_EXISTS";

    /** Upload refused by the extension/real-type allow-list. */
    public static final String FILE_TYPE_NOT_ALLOWED = "FILE_TYPE_NOT_ALLOWED";

    /** Upload above the hard ceiling even after zipping. */
    public static final String FILE_TOO_LARGE = "FILE_TOO_LARGE";

    /** Nothing was attached (empty part or a missing file field). */
    public static final String FILE_EMPTY = "FILE_EMPTY";

    private ErrorCodes() {
    }
}