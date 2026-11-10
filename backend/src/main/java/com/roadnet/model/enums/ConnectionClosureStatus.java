package com.roadnet.model.enums;

public enum ConnectionClosureStatus {
    /** Waiting for the peer's approval. Chat is read-only. */
    PENDING,
    /** Peer approved — the connection is now closed. */
    APPROVED,
    /** Peer declined; the connection stays active. */
    DECLINED,
    /** Peer asked to talk it out first; connection stays active. */
    CHAT_SUGGESTED,
    /** Requester withdrew the request. */
    CANCELLED
}
