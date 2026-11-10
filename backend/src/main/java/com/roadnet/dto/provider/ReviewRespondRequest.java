package com.roadnet.dto.provider;

import jakarta.validation.constraints.NotBlank;

public class ReviewRespondRequest {

    @NotBlank
    private String response;

    public String getResponse() {
        return response;
    }

    public void setResponse(String response) {
        this.response = response;
    }
}