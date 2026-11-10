package com.roadnet.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

/**
 * A checkout submitted from the public landing page by a visitor who is not
 * logged in. The booking is created as PENDING_ADMIN_REVIEW and its slot is
 * locked until an admin approves or rejects it.
 */
public class GuestBookingRequest {

    @NotNull
    private Long listingId;

    @NotNull
    private Long slotId;

    @Positive
    private int guests = 1;

    private String note;

    @NotBlank(message = "fullName is required")
    private String guestName;

    @NotBlank(message = "email is required")
    @Email(message = "email must be a valid email address")
    private String guestEmail;

    @NotBlank(message = "phone is required")
    private String guestPhone;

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

    public String getGuestName() {
        return guestName;
    }

    public void setGuestName(String guestName) {
        this.guestName = guestName;
    }

    public String getGuestEmail() {
        return guestEmail;
    }

    public void setGuestEmail(String guestEmail) {
        this.guestEmail = guestEmail;
    }

    public String getGuestPhone() {
        return guestPhone;
    }

    public void setGuestPhone(String guestPhone) {
        this.guestPhone = guestPhone;
    }
}