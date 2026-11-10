package com.roadnet.dto.organization;

import jakarta.validation.constraints.NotNull;

import java.time.Instant;

public class SlotOnBehalfRequest {

    @NotNull(message = "Start time is required")
    private Instant startTime;

    private int durationMinutes;

    public Instant getStartTime() {
        return startTime;
    }

    public void setStartTime(Instant startTime) {
        this.startTime = startTime;
    }

    public int getDurationMinutes() {
        return durationMinutes;
    }

    public void setDurationMinutes(int durationMinutes) {
        this.durationMinutes = durationMinutes;
    }
}