package com.roadnet.exception;

import org.springframework.http.HttpStatus;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * A refusal the client is expected to react to, not just display.
 *
 * <p>Every commercial rule in ROAD.rw refuses with a stable machine code
 * ({@code PLAN_REQUIRED}, {@code MESSAGE_LIMIT}, {@code EMAIL_NOT_VERIFIED},
 * {@code EMAIL_EXISTS}, ...) plus optional details. The web client switches on
 * {@code code} to open the upgrade modal, start the limit countdown, or offer
 * "Send management request" instead of "Create account". Rules that only lived
 * as prose in an error message could not be tested by the UI, so they live here.
 */
public class ApiException extends RuntimeException {

    /** Stable, machine-readable refusal code. See {@link ErrorCodes}. */
    private final String code;
    private final Map<String, Object> details;

    public ApiException(String message, HttpStatus status) {
        this(message, status, null, Map.of());
    }

    public ApiException(String message, HttpStatus status, String code) {
        this(message, status, code, Map.of());
    }

    public ApiException(String message, HttpStatus status, String code, Map<String, Object> details) {
        super(message);
        this.status = status;
        this.code = code;
        this.details = details == null ? Map.of() : new LinkedHashMap<>(details);
    }

    private final HttpStatus status;

    public HttpStatus getStatus() {
        return status;
    }

    public String getCode() {
        return code;
    }

    public Map<String, Object> getDetails() {
        return details;
    }
}