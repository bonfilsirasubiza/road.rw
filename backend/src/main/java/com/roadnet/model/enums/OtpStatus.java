package com.roadnet.model.enums;

/**
 * Lifecycle of a one-time passcode / token:
 * <ul>
 *   <li>{@code PENDING} — issued and awaiting verification</li>
 *   <li>{@code VERIFIED} — successfully redeemed (single use)</li>
 *   <li>{@code EXPIRED} — max attempts exceeded or TTL passed</li>
 *   <li>{@code REVOKED} — invalidated (e.g. superseded by a new code)</li>
 * </ul>
 */
public enum OtpStatus {
    PENDING,
    VERIFIED,
    EXPIRED,
    REVOKED
}