package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.exception.ErrorCodes;
import com.roadnet.model.User;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * The email-verification gate on anything that moves money or speaks for
 * somebody else.
 *
 * <p>Verification is skippable ("Do this later") because blocking the whole app
 * behind an inbox is how people abandon sign-up. So it is not a wall, it is a
 * gate on the specific actions where an unverified account is a liability:
 * paying, cashing out, and adding a Road Manager to someone's profile.
 *
 * <p>Refusals carry {@code EMAIL_NOT_VERIFIED} so the UI can offer "Verify now"
 * inline instead of a generic error.
 */
@Service
public class VerificationGate {

    public static final String MESSAGE =
            "Verify your email address to continue. It takes about a minute.";

    /**
     * @param action plain-language description shown in the message
     * @throws ApiException 403 {@code EMAIL_NOT_VERIFIED} when unverified
     */
    public void requireEmailVerified(User user, String action) {
        if (user == null || user.isVerified()) {
            return;
        }
        throw new ApiException(MESSAGE + " You need a verified email to " + action + ".",
                HttpStatus.FORBIDDEN, ErrorCodes.EMAIL_NOT_VERIFIED,
                Map.of("action", action, "verifyAt", "/verify-email"));
    }

    public boolean isVerified(User user) {
        return user != null && user.isVerified();
    }

    /** Banner state for the UI: whether to nag, and where the nag goes. */
    public Map<String, Object> state(User user) {
        Map<String, Object> result = new LinkedHashMap<>();
        boolean verified = isVerified(user);
        result.put("emailVerified", verified);
        result.put("bannerVisible", !verified);
        result.put("message", verified ? null : MESSAGE);
        result.put("verifyAt", verified ? null : "/verify-email");
        result.put("blockedActions", verified ? java.util.List.of()
                : java.util.List.of("withdraw", "deposit", "add_manager"));
        return result;
    }
}