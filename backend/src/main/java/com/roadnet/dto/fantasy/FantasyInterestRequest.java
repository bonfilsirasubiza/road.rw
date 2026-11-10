package com.roadnet.dto.fantasy;

/**
 * Express (or set the owner-visibility of) interest in an idea. Expressing
 * interest never contacts the owner and never shares contact details.
 *
 * @param visibleToOwner whether the owner may see that you are interested
 */
public record FantasyInterestRequest(Boolean visibleToOwner) {}
