package com.roadnet.service.trust;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import java.util.Map;

/**
 * HTTP phone gateway for SMS / WhatsApp providers (Twilio, Vonage, AfricasTalking,
 * WhatsApp Business Cloud API, …). Credentials come exclusively from environment
 * variables and are never hardcoded.
 *
 * <p>Enabled with {@code roadnet.phone.provider=http}. When any required
 * credential is missing, {@link #isConfigured()} is {@code false}, sending
 * throws {@link IllegalStateException}, and the missing variable is logged —
 * delivery is never faked.
 */
@Component
@ConditionalOnProperty(name = "roadnet.phone.provider", havingValue = "http")
public class HttpPhoneGateway implements PhoneGateway {

    private static final Logger log = LoggerFactory.getLogger(HttpPhoneGateway.class);

    private final RestTemplate restTemplate;
    private final String providerUrl;
    private final String apiKey;
    private final String from;

    public HttpPhoneGateway(@Value("${roadnet.phone.provider-url:}") String providerUrl,
                            @Value("${roadnet.phone.provider-key:}") String apiKey,
                            @Value("${roadnet.phone.provider-from:}") String from) {
        this.providerUrl = providerUrl;
        this.apiKey = apiKey;
        this.from = from;
        this.restTemplate = new RestTemplate();
    }

    @Override
    public void sendVerificationCode(String phone, String code) {
        if (!isConfigured()) {
            throw new IllegalStateException(
                    "Phone provider not configured: set PHONE_PROVIDER_URL, PHONE_PROVIDER_KEY "
                            + "and PHONE_PROVIDER_FROM environment variables (with roadnet.phone.provider=http). "
                            + "No code was sent.");
        }
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setBearerAuth(apiKey);
        Map<String, Object> body = Map.of(
                "to", phone,
                "from", from,
                "message", "Your ROAD.rw verification code is " + code
        );
        try {
            restTemplate.postForEntity(providerUrl, new HttpEntity<>(body, headers), String.class);
        } catch (RuntimeException ex) {
            log.error("[SMS] provider call failed for phone={}: {}", phone, ex.getMessage());
            throw new IllegalStateException("SMS delivery failed. Try again shortly.", ex);
        }
    }

    @Override
    public boolean isConfigured() {
        return providerUrl != null && !providerUrl.isBlank()
                && apiKey != null && !apiKey.isBlank()
                && from != null && !from.isBlank();
    }

    @Override
    public String providerName() {
        return "http-provider";
    }
}