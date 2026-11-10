package com.roadnet.controller;

import com.roadnet.dto.DiscoverPage;
import com.roadnet.model.User;
import com.roadnet.model.enums.Gender;
import com.roadnet.model.enums.Intention;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.CompatibilityService;
import com.roadnet.service.DiscoverService;
import com.roadnet.service.DiscoverService.DiscoverFilters;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/discover")
public class DiscoverController {

    private final DiscoverService discoverService;
    private final CompatibilityService compatibilityService;

    public DiscoverController(DiscoverService discoverService, CompatibilityService compatibilityService) {
        this.discoverService = discoverService;
        this.compatibilityService = compatibilityService;
    }

    /**
     * The Discover feed. {@code minCompatibility} defaults to 60 and is clamped
     * up to the product floor by the service, so a client cannot lower the bar
     * and surface people below it.
     */
    @GetMapping
    public DiscoverPage discover(@RequestParam(defaultValue = "0") int page,
                                 @RequestParam(defaultValue = "20") int size,
                                 @RequestParam(defaultValue = "60") int minCompatibility,
                                 @RequestParam(required = false) String country,
                                 @RequestParam(required = false) Integer minAge,
                                 @RequestParam(required = false) Integer maxAge,
                                 @RequestParam(required = false) Intention intention,
                                 @RequestParam(required = false) String language,
                                 @RequestParam(required = false) Gender gender,
                                 @RequestParam(required = false) String quick) {
        DiscoverFilters filters = new DiscoverFilters(country, minAge, maxAge, intention, language, gender);
        return discoverService.getDiscoverCandidates(CurrentUser.get().getId(),
                page, Math.min(size, 6), minCompatibility, filters, parseQuick(quick));
    }

    /**
     * Unknown or retired quick-filter values fall back to ANY rather than 400:
     * a stale client should still get a feed. Known values are matched
     * case-insensitively.
     */
    private DiscoverService.QuickFilter parseQuick(String quick) {
        if (quick == null || quick.isBlank()) return DiscoverService.QuickFilter.ANY;
        try {
            return DiscoverService.QuickFilter.valueOf(quick.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            return DiscoverService.QuickFilter.ANY;
        }
    }

    /**
     * The compatibility ceiling this member could reach with the profile they
     * have, plus the ordered next steps to close the gap. Shown when the feed is
     * empty because everything scored below the floor.
     */
    @GetMapping("/profile-score")
    public Map<String, Object> profileScore() {
        User me = CurrentUser.get();
        Map<String, Object> assessment = compatibilityService.selfAssessment(me);
        assessment.put("minCompatibility", DiscoverService.MIN_COMPATIBILITY);
        assessment.put("visibleNow", false);
        return assessment;
    }

    /**
     * Real headline stats for the Discover hero card: people matching the
     * current member's preferences, introductions received, active connections
     * and available communities. Every number is computed server-side from real
     * data — no mock counts.
     */
    @GetMapping("/summary")
    public Map<String, Object> summary() {
        User me = CurrentUser.get();
        Long userId = me.getId();

        Map<String, Object> out = new LinkedHashMap<>();

        // People who match this member's preferences (compatibility >= floor,
        // not already connected, not blocked).
        Long newMatches = discoverService.countMatchingCandidates(userId);
        out.put("newPeopleMatching", newMatches != null ? newMatches : 0L);

        // Introductions received (incoming hellos).
        Long hellosReceived = discoverService.countIncomingIntroductions(userId);
        out.put("hellosReceived", hellosReceived != null ? hellosReceived : 0L);

        // Active connections.
        Long connections = discoverService.countConnections(userId);
        out.put("connections", connections != null ? connections : 0L);

        // Communities available to join.
        Long communities = discoverService.countCommunities(userId);
        out.put("communities", communities != null ? communities : 0L);

        return out;
    }
}
