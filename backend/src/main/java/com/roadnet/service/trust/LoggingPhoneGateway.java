package com.roadnet.service.trust;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/**
 * Development-only phone gateway: logs the code with a clear
 * {@code [SMS-DEV]} marker and never delivers anything. This is the default
 * when no real provider is configured.
 */
@Component
@ConditionalOnProperty(name = "roadnet.phone.provider", havingValue = "log", matchIfMissing = true)
public class LoggingPhoneGateway implements PhoneGateway {

    private static final Logger log = LoggerFactory.getLogger(LoggingPhoneGateway.class);

    @Override
    public void sendVerificationCode(String phone, String code) {
        log.info("[SMS-DEV] would send verification code '{}' to phone '{}' (no SMS/WhatsApp provider configured)",
                code, phone);
    }

    @Override
    public boolean isConfigured() {
        return false;
    }

    @Override
    public String providerName() {
        return "log-only (dev)";
    }
}