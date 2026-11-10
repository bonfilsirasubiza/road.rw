package com.roadnet.model.enums;

/**
 * Purpose of a one-time passcode / token. Drives TTL, delivery channel and
 * allowed flows. Numeric OTPs are used for channel verification
 * ({@code EMAIL_VERIFICATION}, {@code PHONE_VERIFICATION}); password reset
 * uses a high-entropy opaque token delivered by email.
 */
public enum OtpPurpose {
    EMAIL_VERIFICATION,
    PHONE_VERIFICATION,
    PASSWORD_RESET
}