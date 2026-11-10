package com.roadnet.payment.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.net.http.HttpClient;
import java.time.Duration;

/**
 * Wiring for the payment provider stack. Provides the shared HTTP client used
 * by provider integrations so {@code StripePaymentProvider} can be created by
 * Spring despite depending on a JDK type.
 */
@Configuration
public class PaymentProviderConfig {

    @Bean
    public HttpClient paymentsHttpClient() {
        return HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build();
    }
}