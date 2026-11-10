package com.roadnet.model.enums;

/**
 * Lifecycle of a connection dissolution ("divorce") request.
 *
 * <ol>
 *   <li>{@link #PENDING} — raised by the initiator, open until the respondent
 *       answers or {@code deadlineAt} passes.</li>
 *   <li>{@link #ACCEPTED} — the respondent chose to end the connection.</li>
 *   <li>{@link #AUTO_ACCEPTED} — nobody answered before the deadline, so the
 *       scheduler ended it on the respondent's behalf.</li>
 *   <li>{@link #CANCELLED} — the initiator withdrew it. The connection is left
 *       exactly as it was, and a new request may be raised later.</li>
 * </ol>
 *
 * <p>There is deliberately no DECLINED state: the respondent's ways out of a
 * request are to accept it, or to do nothing and let it lapse into
 * auto-acceptance. Only the initiator can cancel.
 */
public enum DivorceRequestStatus {
    PENDING,
    ACCEPTED,
    AUTO_ACCEPTED,
    CANCELLED
}
