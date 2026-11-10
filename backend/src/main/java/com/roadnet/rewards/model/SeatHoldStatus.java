package com.roadnet.rewards.model;

/**
 * Lifecycle of a provisional seat hold. A hold is created when a member picks a
 * date/time slot in the booking wizard, stays ACTIVE for 10 minutes, then is
 * either CONVERTED into a real booking, RELEASED by the member, or EXPIRED by
 * the sweep once its deadline passes.
 */
public enum SeatHoldStatus {
    ACTIVE,
    CONVERTED,
    RELEASED,
    EXPIRED
}
