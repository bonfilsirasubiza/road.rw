package com.roadnet.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Authenticated password change.
 *
 * <p>Distinct from {@link ResetPasswordRequest} because there is no email/token
 * round trip: the caller already holds a valid session, and requiring an inbox to
 * prove something the session already proves would make the forced
 * change-password step (see {@code User.mustChangePassword}) impossible to
 * complete for anyone who cannot receive mail yet — which is exactly the state a
 * freshly created Road-Manager profile is in.
 */
public class ChangePasswordRequest {

    /** The current password, even when it is a temporary one. */
    @NotBlank(message = "Current password is required")
    private String currentPassword;

    @NotBlank(message = "New password is required")
    @Size(min = 8, max = 100, message = "Password must be between 8 and 100 characters")
    private String newPassword;

    @NotBlank(message = "Confirm password is required")
    private String confirmPassword;

    public String getCurrentPassword() {
        return currentPassword;
    }

    public void setCurrentPassword(String currentPassword) {
        this.currentPassword = currentPassword;
    }

    public String getNewPassword() {
        return newPassword;
    }

    public void setNewPassword(String newPassword) {
        this.newPassword = newPassword;
    }

    public String getConfirmPassword() {
        return confirmPassword;
    }

    public void setConfirmPassword(String confirmPassword) {
        this.confirmPassword = confirmPassword;
    }
}