package com.roadnet.model.enums;

public enum RequestStatus {
    PENDING,
    ACCEPTED,
    DECLINED,
    CANCELLED,
    MAYBE_LATER,
    /**
     * Dropped automatically after 7 days without a response. Kept distinct from
     * DECLINED/CANCELLED so the UI can explain that nobody refused — the
     * request simply went stale.
     */
    EXPIRED
}
