package com.roadnet.model.enums;

/**
 * Distinguishes the two kinds of relationship that carry a chat thread.
 *
 * <p>ROAD.rw is a one-partner-at-a-time product: a {@link #MATCH} connection is
 * created by an accepted Discover introduction and a member may only have one
 * active match. {@link #FRIEND} connections are ordinary friendships added from
 * the "Add New Friends" flow; a member may have many of them and they never
 * count towards the one-partner limit.
 *
 * <p>Both types reuse the same {@code Connection} row, and therefore the same
 * message thread, realtime channel and attachment storage.
 */
public enum ConnectionType {
    /** Created from an accepted Discover introduction. Limited to one per member. */
    MATCH,
    /** Created by accepting a friend request. Unlimited per member. */
    FRIEND
}
