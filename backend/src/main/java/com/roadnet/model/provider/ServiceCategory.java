package com.roadnet.model.provider;

/**
 * Fixed taxonomy of service categories. Providers may only choose from these
 * values — never free text. Sexual/adult services are explicitly out of scope.
 */
public enum ServiceCategory {
    WELLNESS,
    MASSAGE,
    COUPLE_EXPERIENCE,
    EVENTS,
    SOCIAL_ACTIVITIES,
    TRAVEL_EXPERIENCES,
    CULTURAL_EXPERIENCES
}