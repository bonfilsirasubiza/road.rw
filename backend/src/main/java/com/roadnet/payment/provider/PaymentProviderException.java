package com.roadnet.payment.provider;

/** Raised when a payment provider call fails (transport, HTTP, or API error). */
public class PaymentProviderException extends Exception {

    public PaymentProviderException(String message) {
        super(message);
    }

    public PaymentProviderException(String message, Throwable cause) {
        super(message, cause);
    }

    public PaymentProviderException(String message, int statusCode, String body) {
        super(message + " (HTTP " + statusCode + (body != null ? ": " + body : "") + ")");
    }
}