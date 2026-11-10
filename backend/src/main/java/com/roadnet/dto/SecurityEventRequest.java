package com.roadnet.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.Map;

/**
 * A client-observed content-protection event (screenshot attempt, DevTools
 * opened, window blurred, screen share started…). The client cannot prevent an
 * OS-level capture, but reporting the attempt gives the trust team an audit
 * trail and lets abuse be correlated after the fact.
 *
 * <p>{@code details} is deliberately small and flat: it is metadata about the
 * event (dwell ms, surface name), never message content.
 */
public class SecurityEventRequest {

    @NotBlank(message = "type is required")
    @Size(max = 40, message = "type is too long")
    private String type;

    @Size(max = 200, message = "target is too long")
    private String target;

    private Map<String, Object> details;

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public String getTarget() { return target; }
    public void setTarget(String target) { this.target = target; }
    public Map<String, Object> getDetails() { return details; }
    public void setDetails(Map<String, Object> details) { this.details = details; }
}
