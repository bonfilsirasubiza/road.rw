package com.roadnet.dto;

import jakarta.validation.constraints.NotBlank;

/** Sends (or resends) a phone-verification code to a phone number. */
public class PhoneVerificationSendRequest {

    @NotBlank(message = "Phone number is required")
    private String phone;

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }
}