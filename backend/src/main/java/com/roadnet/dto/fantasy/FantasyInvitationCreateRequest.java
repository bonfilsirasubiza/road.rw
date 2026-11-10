package com.roadnet.dto.fantasy;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Invite a specific eligible member to an experience idea. */
public record FantasyInvitationCreateRequest(
        @NotNull(message = "Invitee is required")
        Long inviteeId,

        @Size(max = 500, message = "Keep the note to 500 characters or fewer")
        String note
) {}
