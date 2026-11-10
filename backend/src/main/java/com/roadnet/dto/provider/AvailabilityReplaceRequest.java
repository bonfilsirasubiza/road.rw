package com.roadnet.dto.provider;

import java.util.List;

/**
 * Bulk "replace this listing's future availability" payload. Only slots that
 * are not yet locked by a booking are touched; booked slots are preserved.
 */
public class AvailabilityReplaceRequest {

    private List<AvailabilityRequest> slots = List.of();

    public List<AvailabilityRequest> getSlots() {
        return slots;
    }

    public void setSlots(List<AvailabilityRequest> slots) {
        this.slots = slots;
    }
}