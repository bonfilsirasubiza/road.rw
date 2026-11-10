package com.roadnet.service.trust;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.roadnet.exception.ApiException;
import com.roadnet.model.provider.ProviderProfile;
import com.roadnet.model.provider.ProviderVerificationTier;
import com.roadnet.model.trust.CommunityTrustAction;
import com.roadnet.model.trust.CommunityTrustEvent;
import com.roadnet.repository.provider.ProviderProfileRepository;
import com.roadnet.repository.trust.CommunityTrustRepository;
import com.roadnet.service.provider.TrustService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Community Trust: explainable, grant/revoke-based community reputation for
 * providers. Every grant or revoke is recorded with its reason and the scoring
 * factors that contributed, so the system is auditable and transparent.
 *
 * <p>Community Trust is the highest verification tier. Granting it is a deliberate
 * admin action supported by evidence — it is never automatic. The scoring
 * breakdown is surfaced to the user so they understand exactly what contributes
 * to their community reputation.
 */
@Service
public class CommunityTrustService {

    private static final Logger log = LoggerFactory.getLogger(CommunityTrustService.class);

    private final CommunityTrustRepository trustRepository;
    private final ProviderProfileRepository profileRepository;
    private final TrustService trustService;
    private final ObjectMapper objectMapper;

    public CommunityTrustService(CommunityTrustRepository trustRepository,
                                 ProviderProfileRepository profileRepository,
                                 TrustService trustService,
                                 ObjectMapper objectMapper) {
        this.trustRepository = trustRepository;
        this.profileRepository = profileRepository;
        this.trustService = trustService;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public CommunityTrustEvent grantTrust(Long adminUserId, Long targetUserId, String reason,
                                          Map<String, Object> factors) {
        ProviderProfile profile = profileRepository.findByUserId(targetUserId)
                .orElseThrow(() -> new ApiException("Provider profile not found for user " + targetUserId,
                        HttpStatus.NOT_FOUND));

        if (profile.getVerificationLevel() == ProviderVerificationTier.COMMUNITY_TRUSTED) {
            throw new ApiException("User already holds Community Trusted status", HttpStatus.CONFLICT);
        }

        String previousTier = profile.getVerificationLevel().name();
        profile.setVerificationLevel(ProviderVerificationTier.COMMUNITY_TRUSTED);
        profileRepository.save(profile);

        CommunityTrustEvent event = new CommunityTrustEvent();
        event.setTargetUserId(targetUserId);
        event.setAction(CommunityTrustAction.GRANTED);
        event.setAdminUserId(adminUserId);
        event.setReason(reason);
        event.setPreviousTier(previousTier);
        event.setNewTier(ProviderVerificationTier.COMMUNITY_TRUSTED.name());
        try {
            event.setFactorsJson(factors == null ? "{}" : objectMapper.writeValueAsString(factors));
        } catch (Exception ex) {
            event.setFactorsJson("{}");
        }

        log.info("[TRUST] admin={} granted Community Trusted to user={} (was {}): {}",
                adminUserId, targetUserId, previousTier, reason);
        return trustRepository.save(event);
    }

    @Transactional
    public CommunityTrustEvent revokeTrust(Long adminUserId, Long targetUserId, String reason) {
        ProviderProfile profile = profileRepository.findByUserId(targetUserId)
                .orElseThrow(() -> new ApiException("Provider profile not found for user " + targetUserId,
                        HttpStatus.NOT_FOUND));

        if (profile.getVerificationLevel() != ProviderVerificationTier.COMMUNITY_TRUSTED) {
            throw new ApiException("User does not hold Community Trusted status", HttpStatus.CONFLICT);
        }

        String previousTier = profile.getVerificationLevel().name();
        profile.setVerificationLevel(ProviderVerificationTier.IDENTITY_VERIFIED);
        profileRepository.save(profile);

        CommunityTrustEvent event = new CommunityTrustEvent();
        event.setTargetUserId(targetUserId);
        event.setAction(CommunityTrustAction.REVOKED);
        event.setAdminUserId(adminUserId);
        event.setReason(reason);
        event.setPreviousTier(previousTier);
        event.setNewTier(ProviderVerificationTier.IDENTITY_VERIFIED.name());
        event.setFactorsJson("{}");

        log.info("[TRUST] admin={} revoked Community Trusted from user={} (was {}): {}",
                adminUserId, targetUserId, previousTier, reason);
        return trustRepository.save(event);
    }

    @Transactional(readOnly = true)
    public List<CommunityTrustEvent> getTrustHistory(Long userId) {
        return trustRepository.findByTargetUserIdOrderByCreatedAtDesc(userId);
    }

    /**
     * Returns the explainable trust breakdown: the computed score, verification
     * tier, and each factor's contribution. This is what the user sees when they
     * ask "why is my trust score X?".
     */
    @Transactional(readOnly = true)
    public Map<String, Object> getTrustExplanation(Long userId) {
        ProviderProfile profile = profileRepository.findByUserId(userId).orElse(null);
        Map<String, Object> explanation = new LinkedHashMap<>();

        explanation.put("userId", userId);
        explanation.put("verificationTier",
                profile == null ? "NONE" : profile.getVerificationLevel().name());
        explanation.put("communityTrusted",
                profile != null && profile.getVerificationLevel() == ProviderVerificationTier.COMMUNITY_TRUSTED);

        TrustService.TrustResult result = trustService.evaluate(userId);
        explanation.put("score", result.score());
        explanation.put("trustScore", result.score());
        explanation.put("tier", tierFor(result.score()).name());
        explanation.put("verified", result.verified());

        explanation.put("factors", factorMap(result.lens()));
        explanation.put("actions", improvementActions(userId, profile, result.lens(), result.score()));
        explanation.put("grants", trustRepository.countByTargetUserIdAndAction(userId, CommunityTrustAction.GRANTED));
        explanation.put("revocations", trustRepository.countByTargetUserIdAndAction(userId, CommunityTrustAction.REVOKED));

        return explanation;
    }

    /** Numeric, chart-friendly factors. Kept separate from the human strings. */
    private Map<String, Object> factorMap(TrustService.ProfileLens lens) {
        Map<String, Object> factors = new LinkedHashMap<>();
        factors.put("completeness", lens.completeness == null ? 0 : (int) Math.round(lens.completeness.score() * 100));
        factors.put("liveListings", lens.liveListings);
        factors.put("completedBookings", lens.completedBookings);
        factors.put("totalBookings", lens.totalBookings);
        factors.put("reviewCount", lens.reviewCount);
        factors.put("avgRating", Math.round(lens.avgRating * 10.0) / 10.0);
        factors.put("decided", lens.decided);
        return factors;
    }

    /**
     * The five concrete things this member can do next to move their score,
     * each derived from the real factors and each pointing at the screen that
     * completes it. Always returns exactly five entries, highest point impact
     * first, so the UI always has five real rows to render.
     */
    public List<Map<String, Object>> improvementActions(Long userId, ProviderProfile profile,
                                                        TrustService.ProfileLens lens, int score) {
        List<Map<String, Object>> pending = new ArrayList<>();
        List<Map<String, Object>> done = new ArrayList<>();

        boolean verificationApproved = profile != null && verified(profile);
        addAction(pending, done, "VERIFY_IDENTITY",
                "Submit identity verification",
                verificationApproved
                        ? "Your identity documents are approved."
                        : "Verified accounts score the highest — upload a passport or national ID.",
                "/provider/onboarding", verificationApproved ? 1 : 0, 1, 30);

        int completeness = lens.completeness == null ? 0 : (int) Math.round(lens.completeness.score() * 100);
        addAction(pending, done, "COMPLETE_PROFILE",
                "Finish your provider profile",
                completeness >= 100
                        ? "Every profile field is filled in."
                        : "Missing " + (lens.completeness == null ? 8 : lens.completeness.missing())
                          + " profile field(s) — each one lifts your score.",
                "/provider/onboarding", completeness, 100, 15);

        addAction(pending, done, "PUBLISH_LISTING",
                "Keep a live experience listed",
                lens.liveListings > 0
                        ? "You have " + lens.liveListings + " live listing(s)."
                        : "Publish one experience so members can find and book you.",
                "/provider/experiences", lens.liveListings > 0 ? 1 : 0, 1, 10);

        addAction(pending, done, "FULFIL_BOOKINGS",
                "Complete bookings you accept",
                lens.completedBookings > 0
                        ? "You have completed " + lens.completedBookings + " booking(s)."
                        : "Accepting and completing bookings builds your reliability.",
                "/provider/bookings", lens.completedBookings, 5, 15);

        double avg = Math.round(lens.avgRating * 10.0) / 10.0;
        addAction(pending, done, "EARN_REVIEWS",
                "Deliver five-star experiences",
                lens.reviewCount == 0
                        ? "No reviews yet — great service earns them."
                        : "You average " + avg + " from " + lens.reviewCount + " review(s).",
                "/provider/reviews", lens.reviewCount, 5, 15);

        List<Map<String, Object>> all = new ArrayList<>(pending);
        all.addAll(done);
        if (all.size() > 5) {
            return new ArrayList<>(all.subList(0, 5));
        }
        return all;
    }

    private void addAction(List<Map<String, Object>> pending, List<Map<String, Object>> done,
                            String key, String label, String detail, String route,
                            long current, long target, int points) {
        Map<String, Object> action = new LinkedHashMap<>();
        action.put("key", key);
        action.put("label", label);
        action.put("detail", detail);
        action.put("route", route);
        action.put("current", current);
        action.put("target", target);
        action.put("maxPoints", points);
        action.put("completed", current >= target);
        (current >= target ? done : pending).add(action);
    }

    private boolean verified(ProviderProfile profile) {
        return trustService.evaluate(profile.getUserId()).verified();
    }

    /** Display tier derived from the numeric score, matching the badge colours in the UI. */
    public CommunityTier tierFor(int score) {
        if (score >= 90) return CommunityTier.PLATINUM;
        if (score >= 75) return CommunityTier.GOLD;
        if (score >= 50) return CommunityTier.SILVER;
        if (score >= 25) return CommunityTier.BRONZE;
        return CommunityTier.UNRANKED;
    }

    public enum CommunityTier {
        UNRANKED, BRONZE, SILVER, GOLD, PLATINUM
    }
}