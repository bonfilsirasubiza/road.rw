package com.roadnet.controller;

import com.roadnet.dto.fantasy.FantasyInterestRequest;
import com.roadnet.dto.fantasy.FantasyInvitationCreateRequest;
import com.roadnet.dto.fantasy.FantasyInvitationRespondRequest;
import com.roadnet.dto.fantasy.FantasyReportRequest;
import com.roadnet.dto.fantasy.FantasyCategoryResponse;
import com.roadnet.dto.fantasy.FantasyExperienceRequest;
import com.roadnet.dto.fantasy.FantasyExperienceResponse;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.FantasyService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/**
 * The member-facing Fantasy Centre. Every route is authenticated by the global
 * security chain and adult-gated inside {@link FantasyService} (server-side DOB
 * check), so nothing here can be reached by a minor or an unauthenticated call.
 */
@RestController
@RequestMapping("/api/fantasy")
public class FantasyController {

    private final FantasyService fantasy;

    public FantasyController(FantasyService fantasy) {
        this.fantasy = fantasy;
    }

    @GetMapping("/categories")
    public List<FantasyCategoryResponse> categories() {
        return fantasy.listCategories();
    }

    @GetMapping("/experiences")
    public Page<FantasyExperienceResponse> browse(@RequestParam(required = false) Long categoryId,
                                                  @RequestParam(required = false) String city,
                                                  @RequestParam(required = false) String participation,
                                                  @RequestParam(required = false) String q,
                                                  @RequestParam(defaultValue = "0") int page,
                                                  @RequestParam(defaultValue = "20") int size) {
        return fantasy.browse(user(), categoryId, city, participation, q, page, size);
    }

    @GetMapping("/recommendations")
    public List<Map<String, Object>> recommendations(@RequestParam(defaultValue = "6") int limit) {
        return fantasy.recommendations(user(), limit);
    }

    @GetMapping("/experiences/{id}")
    public FantasyExperienceResponse detail(@PathVariable Long id) {
        return fantasy.getDetail(user(), id);
    }

    @PostMapping("/experiences")
    public ResponseEntity<FantasyExperienceResponse> create(@Valid @RequestBody FantasyExperienceRequest req) {
        return ResponseEntity.ok(fantasy.create(user(), req));
    }

    @PutMapping("/experiences/{id}")
    public FantasyExperienceResponse update(@PathVariable Long id, @Valid @RequestBody FantasyExperienceRequest req) {
        return fantasy.update(user(), id, req);
    }

    @PostMapping("/experiences/{id}/archive")
    public FantasyExperienceResponse archive(@PathVariable Long id) {
        return fantasy.archive(user(), id);
    }

    @PostMapping("/experiences/{id}/restore")
    public FantasyExperienceResponse restore(@PathVariable Long id) {
        return fantasy.restore(user(), id);
    }

    @PostMapping("/experiences/{id}/delete")
    public ResponseEntity<Void> softDelete(@PathVariable Long id) {
        fantasy.softDelete(user(), id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/mine")
    public List<FantasyExperienceResponse> mine(@RequestParam(required = false) String status) {
        return fantasy.myExperiences(user(), status);
    }

    @PostMapping("/experiences/{id}/save")
    public ResponseEntity<Void> save(@PathVariable Long id) {
        fantasy.save(user(), id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/experiences/{id}/unsave")
    public ResponseEntity<Void> unsave(@PathVariable Long id) {
        fantasy.unsave(user(), id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/saved")
    public List<FantasyExperienceResponse> saved() {
        return fantasy.listSaved(user());
    }

    @PostMapping("/experiences/{id}/interest")
    public ResponseEntity<Void> expressInterest(@PathVariable Long id,
                                                @RequestBody(required = false) FantasyInterestRequest req) {
        fantasy.expressInterest(user(), id, req);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/experiences/{id}/interest/withdraw")
    public ResponseEntity<Void> withdrawInterest(@PathVariable Long id) {
        fantasy.withdrawInterest(user(), id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/experiences/{id}/interests")
    public List<Map<String, Object>> interestsReceived(@PathVariable Long id) {
        return fantasy.listInterestsReceived(user(), id);
    }

    @PostMapping("/experiences/{id}/invitations")
    public Map<String, Object> invite(@PathVariable Long id,
                                      @Valid @RequestBody FantasyInvitationCreateRequest req) {
        return fantasy.invite(user(), id, req);
    }

    @PostMapping("/invitations/{id}/respond")
    public Map<String, Object> respond(@PathVariable Long id,
                                       @Valid @RequestBody FantasyInvitationRespondRequest req) {
        return fantasy.respond(user(), id, req);
    }

    @PostMapping("/invitations/{id}/withdraw")
    public ResponseEntity<Void> withdrawInvitation(@PathVariable Long id) {
        fantasy.withdrawInvitation(user(), id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/invitations/received")
    public List<Map<String, Object>> invitationsReceived() {
        return fantasy.listInvitationsReceived(user());
    }

    @GetMapping("/invitations/sent")
    public List<Map<String, Object>> invitationsSent() {
        return fantasy.listInvitationsSent(user());
    }

    @PostMapping("/experiences/{id}/report")
    public ResponseEntity<Void> reportExperience(@PathVariable Long id,
                                                 @Valid @RequestBody FantasyReportRequest req) {
        fantasy.reportExperience(user(), id, req);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/invitations/{id}/report")
    public ResponseEntity<Void> reportInvitation(@PathVariable Long id,
                                                 @Valid @RequestBody FantasyReportRequest req) {
        fantasy.reportInvitation(user(), id, req);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/adult-optin")
    public Map<String, Object> adultOptIn(@RequestBody Map<String, Boolean> body) {
        boolean enabled = Boolean.TRUE.equals(body.get("optIn"));
        return Map.of("optIn", fantasy.setAdultOptIn(user(), enabled));
    }

    /**
     * Current state for the Settings toggle: whether the adult category is
     * available platform-wide, whether this member is old enough, and whether
     * they have opted in. Read-only and never throws for a minor.
     */
    @GetMapping("/adult-optin")
    public Map<String, Object> adultOptInStatus() {
        var me = user();
        return Map.of(
                "optIn", me.isFantasyAdultOptin(),
                "flagEnabled", fantasy.adultFlagEnabled(),
                "eligible", fantasy.adultEligible(me));
    }

    private com.roadnet.model.User user() {
        return CurrentUser.get();
    }
}
