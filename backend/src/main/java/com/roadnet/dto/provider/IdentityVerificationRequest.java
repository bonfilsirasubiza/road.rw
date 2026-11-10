package com.roadnet.dto.provider;

import jakarta.validation.constraints.Size;

/** Optional identity-document reference for `PUT /api/provider/verification/identity`. */
public class IdentityVerificationRequest {

    @Size(max = 500, message = "Document reference must be at most 500 characters")
    private String documentUrl;

    public String getDocumentUrl() {
        return documentUrl;
    }

    public void setDocumentUrl(String documentUrl) {
        this.documentUrl = documentUrl;
    }
}