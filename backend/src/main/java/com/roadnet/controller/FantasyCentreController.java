package com.roadnet.controller;

import com.roadnet.dto.fantasy.FantasyAssistantRequest;
import com.roadnet.dto.fantasy.FantasyCollectionRequest;
import com.roadnet.dto.fantasy.FantasyCollectionResponse;
import com.roadnet.dto.fantasy.FantasyJournalRequest;
import com.roadnet.dto.fantasy.FantasyJournalResponse;
import com.roadnet.dto.fantasy.FantasyMatchResponse;
import com.roadnet.dto.fantasy.FantasyPlanRequest;
import com.roadnet.dto.fantasy.FantasyPlanResponse;
import com.roadnet.dto.fantasy.FantasyProfileRequest;
import com.roadnet.dto.fantasy.FantasyProfileResponse;
import com.roadnet.dto.fantasy.FantasyReportRequest;
import com.roadnet.model.User;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.FantasyAssistantService;
import com.roadnet.service.FantasyCollectionService;
import com.roadnet.service.FantasyDashboardService;
import com.roadnet.service.FantasyJournalService;
import com.roadnet.service.FantasyMatchingService;
import com.roadnet.service.FantasyPlanService;
import com.roadnet.service.FantasyProfileService;
import com.roadnet.service.FantasySafetyService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/**
 * The expanded member-facing Fantasy Centre: dashboard, profile, journal,
 * collections, planner, matches, assistant and safety. All routes are behind
 * the authenticated chain and adult-gated in the services.
 */
@RestController
@RequestMapping("/api/fantasy")
public class FantasyCentreController {

    private final FantasyDashboardService dashboard;
    private final FantasyProfileService profile;
    private final FantasyJournalService journal;
    private final FantasyCollectionService collections;
    private final FantasyPlanService plans;
    private final FantasyMatchingService matching;
    private final FantasyAssistantService assistant;
    private final FantasySafetyService safety;

    public FantasyCentreController(FantasyDashboardService dashboard,
                                   FantasyProfileService profile,
                                   FantasyJournalService journal,
                                   FantasyCollectionService collections,
                                   FantasyPlanService plans,
                                   FantasyMatchingService matching,
                                   FantasyAssistantService assistant,
                                   FantasySafetyService safety) {
        this.dashboard = dashboard;
        this.profile = profile;
        this.journal = journal;
        this.collections = collections;
        this.plans = plans;
        this.matching = matching;
        this.assistant = assistant;
        this.safety = safety;
    }

    // ------------------------------------------------------------------ dashboard

    @GetMapping("/dashboard")
    public Map<String, Object> dashboard() {
        return dashboard.dashboard(user());
    }

    // ------------------------------------------------------------------ profile

    @GetMapping("/profile")
    public FantasyProfileResponse getProfile() {
        return profile.get(user());
    }

    @PutMapping("/profile")
    public FantasyProfileResponse saveProfile(@Valid @RequestBody FantasyProfileRequest req) {
        return profile.save(user(), req);
    }

    @PostMapping("/profile/pause")
    public FantasyProfileResponse pauseProfile() {
        return profile.pause(user());
    }

    @PostMapping("/profile/resume")
    public FantasyProfileResponse resumeProfile() {
        return profile.resume(user());
    }

    @GetMapping("/profile/preview")
    public FantasyProfileResponse previewProfile() {
        return profile.preview(user());
    }

    // ------------------------------------------------------------------ journal

    @GetMapping("/journal")
    public List<FantasyJournalResponse> journal() {
        return journal.list(user());
    }

    @PostMapping("/journal")
    public FantasyJournalResponse createJournal(@Valid @RequestBody FantasyJournalRequest req) {
        return journal.create(user(), req);
    }

    @PutMapping("/journal/{id}")
    public FantasyJournalResponse updateJournal(@PathVariable Long id,
                                                @Valid @RequestBody FantasyJournalRequest req) {
        return journal.update(user(), id, req);
    }

    @DeleteMapping("/journal/{id}")
    public ResponseEntity<Void> deleteJournal(@PathVariable Long id) {
        journal.delete(user(), id);
        return ResponseEntity.noContent().build();
    }

    // ------------------------------------------------------------------ collections

    @GetMapping("/collections")
    public List<FantasyCollectionResponse> collections() {
        return collections.list(user());
    }

    @GetMapping("/collections/{id}")
    public FantasyCollectionResponse collection(@PathVariable Long id) {
        return collections.get(user(), id);
    }

    @PostMapping("/collections")
    public FantasyCollectionResponse createCollection(@Valid @RequestBody FantasyCollectionRequest req) {
        return collections.create(user(), req);
    }

    @PutMapping("/collections/{id}")
    public FantasyCollectionResponse updateCollection(@PathVariable Long id,
                                                      @Valid @RequestBody FantasyCollectionRequest req) {
        return collections.update(user(), id, req);
    }

    @DeleteMapping("/collections/{id}")
    public ResponseEntity<Void> deleteCollection(@PathVariable Long id) {
        collections.delete(user(), id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/collections/{id}/items/{experienceId}")
    public FantasyCollectionResponse addCollectionItem(@PathVariable Long id,
                                                       @PathVariable Long experienceId) {
        return collections.addItem(user(), id, experienceId);
    }

    @DeleteMapping("/collections/{id}/items/{experienceId}")
    public FantasyCollectionResponse removeCollectionItem(@PathVariable Long id,
                                                          @PathVariable Long experienceId) {
        return collections.removeItem(user(), id, experienceId);
    }

    // ------------------------------------------------------------------ planner

    @GetMapping("/plans")
    public List<FantasyPlanResponse> plans(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime to) {
        return plans.list(user(), from, to);
    }

    @PostMapping("/plans")
    public FantasyPlanResponse createPlan(@Valid @RequestBody FantasyPlanRequest req) {
        return plans.create(user(), req);
    }

    @PutMapping("/plans/{id}")
    public FantasyPlanResponse updatePlan(@PathVariable Long id,
                                          @Valid @RequestBody FantasyPlanRequest req) {
        return plans.update(user(), id, req);
    }

    @DeleteMapping("/plans/{id}")
    public ResponseEntity<Void> deletePlan(@PathVariable Long id) {
        plans.delete(user(), id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/plans/{id}/consent")
    public FantasyPlanResponse consentPlan(@PathVariable Long id) {
        return plans.consent(user(), id);
    }

    @PostMapping("/plans/{id}/confirm")
    public FantasyPlanResponse confirmPlan(@PathVariable Long id) {
        return plans.confirm(user(), id);
    }

    @PostMapping("/plans/{id}/complete")
    public FantasyPlanResponse completePlan(@PathVariable Long id) {
        return plans.complete(user(), id);
    }

    @PostMapping("/plans/{id}/cancel")
    public FantasyPlanResponse cancelPlan(@PathVariable Long id) {
        return plans.cancel(user(), id);
    }

    // ------------------------------------------------------------------ matches

    @GetMapping("/matches")
    public List<FantasyMatchResponse> matches() {
        return matching.list(user());
    }

    @PostMapping("/matches/refresh")
    public List<FantasyMatchResponse> refreshMatches() {
        return matching.refresh(user());
    }

    @PostMapping("/matches/{id}/save")
    public FantasyMatchResponse saveMatch(@PathVariable Long id) {
        return matching.save(user(), id);
    }

    @PostMapping("/matches/{id}/hide")
    public ResponseEntity<Void> hideMatch(@PathVariable Long id) {
        matching.hide(user(), id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/matches/{id}")
    public ResponseEntity<Void> removeMatch(@PathVariable Long id) {
        matching.remove(user(), id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/matches/{id}/block")
    public ResponseEntity<Void> blockMatch(@PathVariable Long id) {
        matching.block(user(), matching.matchedUserId(user(), id));
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/matches/{id}/report")
    public ResponseEntity<Void> reportMatch(@PathVariable Long id,
                                            @Valid @RequestBody FantasyReportRequest req) {
        matching.report(user(), matching.matchedUserId(user(), id), req.reason());
        return ResponseEntity.noContent().build();
    }

    // ------------------------------------------------------------------ assistant + safety

    @PostMapping("/assistant")
    public Map<String, Object> assistant(@Valid @RequestBody FantasyAssistantRequest req) {
        return assistant.ask(user(), req.message());
    }

    @GetMapping("/safety")
    public Map<String, Object> safety() {
        return safety.state(user());
    }

    @PostMapping("/safety/acknowledge")
    public Map<String, Object> acknowledgeSafety() {
        return safety.acknowledge(user());
    }

    private User user() {
        return CurrentUser.get();
    }
}
