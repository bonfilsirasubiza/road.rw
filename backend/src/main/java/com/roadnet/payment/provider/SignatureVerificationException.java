package com.roadnet.payment.provider;

/** Raised when a webhook signature is absent, malformed, stale, or invalid. */
public class SignatureVerificationException extends Exception {

    public SignatureVerificationException(String message) {
        super(message);
    }
}