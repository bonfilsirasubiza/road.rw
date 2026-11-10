package com.roadnet.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Body for {@code POST /api/admin/partners/{userId}/reject}. A reason is
 * mandatory so the applicant always learns why they were rejected and what to
 * correct before re-applying.
 */
public class PartnerRejectRequest {

    @NotBlank(message = "A rejection reason is required")
    @Size(max = 1000, message = "Rejection reason must be at most 1000 characters")
    private String reason;

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }
}
