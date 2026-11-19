package com.roadnet.service;

import com.roadnet.dto.fantasy.FantasyProfileResponse;
import com.roadnet.model.User;
import com.roadnet.model.fantasy.FantasyInvitation;
import com.roadnet.model.fantasy.FantasyJournalEntry;
import com.roadnet.model.fantasy.FantasyMatch;
import com.roadnet.model.fantasy.FantasyPlan;
import com.roadnet.repository.fantasy.FantasyCollectionRepository;
import com.roadnet.repository.fantasy.FantasyInvitationRepository;
import com.roadnet.repository.fantasy.FantasyJournalRepository;
import com.roadnet.repository.fantasy.FantasyMatchRepository;
import com.roadnet.repository.fantasy.FantasyPlanRepository;
import com.roadnet.repository.fantasy.FantasySavedExperienceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** Aggregate, real-count dashboard for the Fantasy Centre home screen. */
@Service
public class FantasyDashboardService {

    private final FantasyService fantasy;
    private final FantasyProfileService profileService;
    private final FantasyJournalRepository journal;
    private final FantasyCollectionRepository collections;
    private final FantasyPlanRepository plans;
    private final FantasyMatchRepository matches;
    private final FantasySavedExperienceRepository saves;
    private final FantasyInvitationRepository invitations;
    private final FantasySafetyService safety;

    public FantasyDashboardService(FantasyService fantasy,
                                   FantasyProfileService profileService,
                                   FantasyJournalRepository journal,
                                   FantasyCollectionRepository collections,
                                   FantasyPlanRepository plans,
                                   FantasyMatchRepository matches,
                                   FantasySavedExperienceRepository saves,
                                   FantasyInvitationRepository invitations,
                                   FantasySafetyService safety) {
        this.fantasy = fantasy;
        this.profileService = profileService;
        this.journal = journal;
        this.collections = collections;
        this.plans = plans;
        this.matches = matches;
        this.saves = saves;
        this.invitations = invitations;
        this.safety = safety;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> dashboard(User viewer) {
        fantasy.requireAdult(viewer);
        FantasyProfileResponse profile = profileService.get(viewer);
        LocalDateTime now = LocalDateTime.now();

        List<FantasyPlan.PlanStatus> open = List.of(FantasyPlan.PlanStatus.PLANNED, FantasyPlan.PlanStatus.CONFIRMED);
        Map<String, Object> counts = new LinkedHashMap<>();
        counts.put("saved", saves.findByUserIdOrderByCreatedAtDesc(viewer.getId()).size());
        counts.put("journal", journal.countByUserId(viewer.getId()));
        counts.put("collections", collections.countByUserId(viewer.getId()));
        counts.put("plans", plans.countByUserId(viewer.getId()));
        counts.put("upcomingPlans", plans.countByUserIdAndStatusInAndScheduledAtAfter(viewer.getId(), open, now));
        counts.put("matches", matches.countByUserIdAndStatusIn(viewer.getId(),
                List.of(FantasyMatch.MatchStatus.ACTIVE, FantasyMatch.MatchStatus.SAVED)));
        counts.put("pendingInvitations", invitations.countByInviteeIdAndStatus(
                viewer.getId(), FantasyInvitation.FantasyInvitationStatus.PENDING));
        counts.put("profileCompleteness", profile.completeness());

        List<Map<String, Object>> upcoming = plans
                .findTop5ByUserIdAndStatusInAndScheduledAtAfterOrderByScheduledAtAsc(viewer.getId(), open, now)
                .stream().map(this::planSummary).toList();

        List<Map<String, Object>> recentJournal = journal
                .findByUserIdOrderByEntryDateDescCreatedAtDesc(viewer.getId()).stream()
                .limit(3).map(this::journalSummary).toList();

        List<Map<String, Object>> recentMatches = matches
                .findByUserIdAndStatusNotOrderByScoreDescUpdatedAtDesc(viewer.getId(), FantasyMatch.MatchStatus.HIDDEN)
                .stream().limit(3).map(this::matchSummary).toList();

        Map<String, Object> safetyState = safety.state(viewer);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("profile", profile);
        result.put("counts", counts);
        result.put("upcomingPlans", upcoming);
        result.put("recentJournal", recentJournal);
        result.put("recentMatches", recentMatches);
        result.put("safety", safetyState);
        result.put("sections", sections());
        result.put("privacyNotice", "Everything here is private by default. You choose what to share, "
                + "and you can pause discovery or delete your data at any time.");
        return result;
    }

    /** The dashboard sections the client can render as tabs. */
    private List<Map<String, Object>> sections() {
        Set<String> keys = new LinkedHashSet<>(List.of(
                "overview", "profile", "categories", "ideas", "saved", "journal", "collections",
                "planner", "matches", "invitations", "assistant", "safety", "privacy"));
        return keys.stream().map(key -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("key", key);
            row.put("label", switch (key) {
                case "overview" -> "Overview";
                case "profile" -> "My fantasy profile";
                case "categories" -> "Browse categories";
                case "ideas" -> "Explore ideas";
                case "saved" -> "Saved ideas";
                case "journal" -> "Journal";
                case "collections" -> "Collections";
                case "planner" -> "Planner";
                case "matches" -> "Matches";
                case "invitations" -> "Invitations";
                case "assistant" -> "Assistant";
                case "safety" -> "Safety";
                default -> "Privacy";
            });
            return row;
        }).toList();
    }

    private Map<String, Object> planSummary(FantasyPlan plan) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", plan.getId());
        row.put("title", plan.getTitle());
        row.put("scheduledAt", plan.getScheduledAt());
        row.put("status", plan.getStatus().name());
        row.put("location", plan.getLocation());
        return row;
    }

    private Map<String, Object> journalSummary(FantasyJournalEntry entry) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", entry.getId());
        row.put("title", entry.getTitle());
        row.put("mood", entry.getMood());
        row.put("entryDate", entry.getEntryDate());
        return row;
    }

    private Map<String, Object> matchSummary(FantasyMatch match) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", match.getId());
        row.put("matchedUserId", match.getMatchedUserId());
        row.put("score", match.getScore());
        row.put("status", match.getStatus().name());
        return row;
    }
}
