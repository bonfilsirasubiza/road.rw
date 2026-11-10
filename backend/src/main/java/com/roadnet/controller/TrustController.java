package com.roadnet.controller;

import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.model.trust.CommunityTrustEvent;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.trust.CommunityTrustService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/trust")
public class TrustController {

    private final CommunityTrustService trustService;

    public TrustController(CommunityTrustService trustService) {
        this.trustService = trustService;
    }

    @GetMapping("/my-score")
    public ResponseEntity<Map<String, Object>> myScore() {
        User user = requireUser();
        return ResponseEntity.ok(trustService.getTrustExplanation(user.getId()));
    }

    @GetMapping("/my-history")
    public ResponseEntity<List<CommunityTrustEvent>> myHistory() {
        User user = requireUser();
        return ResponseEntity.ok(trustService.getTrustHistory(user.getId()));
    }

    /**
     * Another member's trust standing, so owner and public profiles render the
     * same badge, tier and improvement actions from one source.
     */
    @GetMapping("/{userId}")
    public ResponseEntity<Map<String, Object>> forUser(@PathVariable Long userId) {
        requireUser();
        return ResponseEntity.ok(trustService.getTrustExplanation(userId));
    }

    private User requireUser() {
        User user = CurrentUser.get();
        if (user == null) {
            throw new ApiException("Not authenticated", HttpStatus.UNAUTHORIZED);
        }
        return user;
    }
}