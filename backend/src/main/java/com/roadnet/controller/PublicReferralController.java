package com.roadnet.controller;

import com.roadnet.rewards.service.RewardsCoreService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Unauthenticated link-code lookup.
 *
 * <p>{@code GET /api/public/referral/{code}} resolves a shared {@code ?ref=...}
 * code to a minimal view of the referrer, so an incoming visitor can be shown
 * who invited them before (or while) they sign up. SecurityConfig permits
 * {@code /api/public/**} without a token; the payload itself is restricted to
 * display-only fields by {@link RewardsCoreService#publicReferralLookup}.
 */
@RestController
@RequestMapping("/api/public/referral")
public class PublicReferralController {

    private final RewardsCoreService core;

    public PublicReferralController(RewardsCoreService core) {
        this.core = core;
    }

    @GetMapping("/{code}")
    public Map<String, Object> lookup(@PathVariable String code) {
        return core.publicReferralLookup(code);
    }
}
