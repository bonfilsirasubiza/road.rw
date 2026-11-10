package com.roadnet.dto.provider;

import com.roadnet.model.provider.VerificationType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class VerificationRequest {

    @NotNull(message = "Verification type is required")
    private VerificationType type;

    @NotBlank(message = "Document url/reference is required")
    @Size(max = 500, message = "Document reference must be at most 500 characters")
    private String documentUrl;

    public VerificationType getType() {
        return type;
    }

    public void setType(VerificationType type) {
        this.type = type;
    }

    public String getDocumentUrl() {
        return documentUrl;
    }

    public void setDocumentUrl(String documentUrl) {
        this.documentUrl = documentUrl;
    }
}