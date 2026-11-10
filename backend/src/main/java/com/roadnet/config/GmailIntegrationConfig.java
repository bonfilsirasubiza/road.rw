package com.roadnet.config;

import com.roadnet.service.gmail.GmailInboxProperties;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;

/**
 * Registers the read-only Gmail inbox configuration properties
 * ({@code roadnet.gmail.*}).
 */
@Configuration
@EnableConfigurationProperties(GmailInboxProperties.class)
public class GmailIntegrationConfig {
}