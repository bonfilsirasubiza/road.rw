package com.roadnet.service;

/**
 * Canonical in-app destinations for notifications.
 *
 * <p>Every notification the platform sends should carry an {@code actionUrl} so the
 * client can open the exact screen the event belongs to instead of dropping the
 * recipient on the notification list. Routes here must stay in sync with
 * {@code frontend/src/App.jsx}.</p>
 */
public final class NotificationAction {

    public static final String DISCOVER = "/discover";
    public static final String MOMENTS = "/moments";
    public static final String PROFILE = "/profile";
    public static final String CONNECTIONS = "/connection";
    public static final String INTRODUCTIONS = "/introduction";
    public static final String SETTINGS = "/settings";
    public static final String SAFETY = "/safety";
    public static final String PASSPORT = "/passport";
    public static final String SUBSCRIPTION = "/subscription";
    public static final String HUBS = "/hubs";
    public static final String MARKETPLACE = "/marketplace";
    public static final String EXPERIENCES = "/experiences";
    public static final String ROAD_CARDS = "/rewards/cards";
    public static final String ROAD_EVENTS = "/rewards/events";
    public static final String ROAD_MANAGER = "/road-manager";
    public static final String FANTASY_INVITATIONS = "/fantasy/invitations";
    public static final String FANTASY_MINE = "/fantasy/mine";
    public static final String FANTASY_MATCHES = "/fantasy/matches";
    public static final String FANTASY_PLANS = "/fantasy/planner";
    public static final String FANTASY_SAFETY = "/fantasy/safety";

    private NotificationAction() {
    }

    /** Another member's public profile — used by likes, passport updates and match events. */
    public static String member(Long userId) {
        return userId == null ? DISCOVER : "/member/" + userId;
    }

    /** A single chat thread. */
    public static String chat(Long connectionId) {
        return connectionId == null ? CONNECTIONS : CONNECTIONS + "?connection=" + connectionId;
    }

    /** A single introduction / friend request. */
    public static String introduction(Long introductionId) {
        return introductionId == null ? INTRODUCTIONS : INTRODUCTIONS + "?request=" + introductionId;
    }

    /** A marketplace experience / listing detail. */
    public static String experience(Long listingId) {
        return listingId == null ? EXPERIENCES : EXPERIENCES + "?experience=" + listingId;
    }

    /** A Road Event detail. */
    public static String roadEvent(Long eventId) {
        return eventId == null ? ROAD_EVENTS : ROAD_EVENTS + "?event=" + eventId;
    }

    /** A Road Card instance (sent or received). */
    public static String roadCard(Long cardId) {
        return cardId == null ? ROAD_CARDS : ROAD_CARDS + "?card=" + cardId;
    }

    /** A single moment (or comment thread) inside the Moments feed. */
    public static String moment(Long momentId) {
        return momentId == null ? MOMENTS : MOMENTS + "?moment=" + momentId;
    }

    /** A specific city hub. */
    public static String cityHub(String city) {
        return city == null || city.isBlank() ? HUBS : HUBS + "?city=" + city.trim().replace(' ', '+');
    }
}
