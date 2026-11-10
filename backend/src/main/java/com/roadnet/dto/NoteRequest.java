package com.roadnet.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class NoteRequest {

    @NotBlank(message = "note is required")
    @Size(min = 2, max = 2000, message = "Note must be between 2 and 2000 characters")
    private String note;

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
}