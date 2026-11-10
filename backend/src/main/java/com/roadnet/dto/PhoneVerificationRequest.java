package com.roadnet.dto;

import jakarta.validation.constraints.NotBlank;

/** Verifies a phone number with a one-time code. */
public class PhoneVerificationRequest {

    @NotBlank(message = "Phone number is required")
    private String phone;

    @NotBlank(message = "Verification code is required")
    private String code;

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }
}