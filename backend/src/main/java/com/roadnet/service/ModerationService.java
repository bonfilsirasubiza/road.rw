package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.ImageModeration;
import com.roadnet.model.enums.ModerationStatus;
import com.roadnet.repository.ImageModerationRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.util.Map;
import java.util.UUID;

@Service
public class ModerationService {

    private final ImageModerationRepository moderationRepository;
    private final String moderationApiUrl;
    private final RestClient restClient;

    public ModerationService(ImageModerationRepository moderationRepository,
                             @Value("${roadnet.moderation.api-url:}") String moderationApiUrl) {
        this.moderationRepository = moderationRepository;
        this.moderationApiUrl = moderationApiUrl;
        this.restClient = moderationApiUrl != null && !moderationApiUrl.isBlank()
                ? RestClient.create(moderationApiUrl) : null;
    }

    public record ModerationResult(ModerationStatus status, Double score, String reason) {}

    public ModerationResult moderate(byte[] content, String imageUrl, Long userId, String context) {
        // If no external moderation API configured, log and auto-approve (fail-open for dev)
        if (restClient == null) {
            saveRecord(imageUrl, userId, context, ModerationStatus.APPROVED, 1.0, "Auto-approved (no moderation API configured)");
            return new ModerationResult(ModerationStatus.APPROVED, 1.0, "Auto-approved (no moderation API configured)");
        }

        try {
            // Call external moderation API
            Map<String, Object> response = restClient.post()
                    .uri("/moderate")
                    .contentType(MediaType.APPLICATION_OCTET_STREAM)
                    .body(content)
                    .retrieve()
                    .body(Map.class);

            Double score = response != null ? ((Number) response.get("score")).doubleValue() : 1.0;
            String reason = response != null ? (String) response.get("reason") : "No reason provided";

            ModerationStatus status;
            if (score >= 0.8) {
                status = ModerationStatus.APPROVED;
            } else if (score >= 0.5) {
                status = ModerationStatus.FLAGGED_FOR_REVIEW;
            } else {
                status = ModerationStatus.REJECTED;
            }

            saveRecord(imageUrl, userId, context, status, score, reason);
            return new ModerationResult(status, score, reason);

        } catch (RestClientException ex) {
            // On moderation API failure, log and reject to be safe
            saveRecord(imageUrl, userId, context, ModerationStatus.REJECTED, 0.0, "Moderation service unavailable: " + ex.getMessage());
            return new ModerationResult(ModerationStatus.REJECTED, 0.0, "Moderation service unavailable");
        }
    }

    private void saveRecord(String imageUrl, Long userId, String context,
                            ModerationStatus status, Double score, String reason) {
        ImageModeration record = new ImageModeration(userId, imageUrl, context, status, score, reason);
        moderationRepository.save(record);
    }

    public void enforceApproved(ModerationResult result, String feature) {
        if (result.status() == ModerationStatus.REJECTED) {
            throw new ApiException(
                    feature + " rejected by moderation: " + result.reason(),
                    HttpStatus.FORBIDDEN);
        }
        if (result.status() == ModerationStatus.FLAGGED_FOR_REVIEW) {
            throw new ApiException(
                    feature + " requires manual review. Please try a different image.",
                    HttpStatus.FORBIDDEN);
        }
    }
}