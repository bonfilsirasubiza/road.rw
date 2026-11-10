package com.roadnet.dto.provider;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

/**
 * A client's request to book a listing for a specific availability slot.
 * (Used by the provider track's client-simulation stub and by the client track.)
 */
public class BookingRequest {

    @NotNull
    private Long listingId;

    @NotNull
    private Long slotId;

    @Positive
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