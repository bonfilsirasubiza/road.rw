package com.roadnet.dto.organization;

import jakarta.validation.constraints.NotNull;

public class BookingOnBehalfRequest {

    @NotNull(message = "Listing id is required")
    private Long listingId;

    @NotNull(message = "Slot id is required")
    private Long slotId;

    private int guests = 1;

    private String note;

    public Long getListingId() {
        return listingId;
    }

    public void setListingId(Long listingId) {
        this.listingId = listingId;
    }

    public Long getSlotId() {
        return slotId;
    }

    public void setSlotId(Long slotId) {
        this.slotId = slotId;
    }

    public int getGuests() {
        return guests;
    }

    public void setGuests(int guests) {
        this.guests = guests;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }
}