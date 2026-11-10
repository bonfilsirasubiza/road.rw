package com.roadnet.dto;

import jakarta.validation.constraints.NotBlank;

public class ProfileChangesRequest {

    @NotBlank(message = "notes is required")
    private String notes;

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
