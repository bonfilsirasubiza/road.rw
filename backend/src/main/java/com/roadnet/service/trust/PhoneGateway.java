package com.roadnet.service.trust;

/**
 * Abstraction over the SMS / WhatsApp delivery channel used for phone
 * verification one-time passcodes.
 *
 * <p>Implementations never fake success: when a gateway is not configured,
 * {@link #isConfigured()} is {@code false} and callers surface that clearly
 * instead of pretending the code was delivered.
 */
public interface PhoneGateway {

    /**
     * Delivers the verification code to a user's phone.
     *
     * @param phone international-format phone number the code should reach
     * @param code the one-time passcode to deliver
     * @throws IllegalStateException when the gateway is not configured
     */
    void sendVerificationCode(String phone, String code);

    /** Whether an external provider is actually configured (credentials present). */
    boolean isConfigured();

    /** Human-readable provider name for logging/reporting. */
    String providerName();
}