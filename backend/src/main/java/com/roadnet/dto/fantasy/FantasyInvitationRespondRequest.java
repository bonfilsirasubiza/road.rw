package com.roadnet.dto.fantasy;

import jakarta.validation.constraints.NotNull;

/**
 * Respond to a pending invitation.
 *
 * @param consentConfirmed must be true to accept; records the safety/consent
 *                         screen acknowledgement with a timestamp
 */
public record FantasyInvitationRespondRequest(
        @NotNull(message = "accept is required")
        Boolean accept,

        Boolean consentConfirmed
) {}
