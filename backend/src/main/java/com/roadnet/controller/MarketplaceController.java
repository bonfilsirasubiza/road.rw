package com.roadnet.controller;

import com.roadnet.dto.PagedResponse;
import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.MarketplaceService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasAnyRole('SUPER_ADMIN','CONTENT_MODERATOR','SUPPORT_AGENT','ANALYST_READONLY')")
public class MarketplaceController {

    private final MarketplaceService service;

    public MarketplaceController(MarketplaceService service) {
        this.service = service;
    }

    // ===== LISTINGS =====
    @GetMapping("/listings/pending")
    public ResponseEntity<?> pendingListings() {
        return ResponseEntity.ok(service.pendingListings());
    }

    @GetMapping("/listings")
    public ResponseEntity<?> searchListings(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) Long providerId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(service.searchListings(status, category, providerId, page, size));
    }

    @PostMapping("/listings/{id}/approve")
    public ResponseEntity<Map<String, Object>> approve(@PathVariable Long id, HttpServletRequest http) {
        return ResponseEntity.ok(service.approveListing(currentAdminId(), id, http.getRemoteAddr()));
    }

    @PostMapping("/listings/{id}/reject")
    public ResponseEntity<Map<String, Object>> reject(@PathVariable Long id,
                                                      @RequestBody Map<String, String> body,
                                                      HttpServletRequest http) {
        return ResponseEntity.ok(service.rejectListing(currentAdminId(), id, body.get("reason"), http.getRemoteAddr()));
    }

    @PostMapping("/listings/{id}/suspend")
    public ResponseEntity<Map<String, Object>> suspend(@PathVariable Long id, HttpServletRequest http) {
        return ResponseEntity.ok(service.suspendListing(currentAdminId(), id, http.getRemoteAddr()));
    }

    // ===== PROVIDERS =====
    @GetMapping("/providers")
    public ResponseEntity<?> listProviders(@RequestParam(required = false) String status) {
        return ResponseEntity.ok(service.listProviders(status));
    }

    @GetMapping("/providers/{id}")
    public ResponseEntity<?> getProvider(@PathVariable Long id) {
        return ResponseEntity.ok(service.getProvider(id));
    }

    @GetMapping("/providers/{id}/performance")
    public ResponseEntity<?> providerPerformance(@PathVariable Long id) {
        return ResponseEntity.ok(service.providerPerformance(id));
    }

    @PostMapping("/providers/{id}/verify")
    public ResponseEntity<Map<String, Object>> verifyProvider(@PathVariable Long id, HttpServletRequest http) {
        return ResponseEntity.ok(service.verifyProvider(currentAdminId(), id, http.getRemoteAddr()));
    }

    @PostMapping("/providers/{id}/reject")
    public ResponseEntity<Map<String, Object>> rejectProvider(@PathVariable Long id, HttpServletRequest http) {
        return ResponseEntity.ok(service.rejectProvider(currentAdminId(), id, http.getRemoteAddr()));
    }

    @PostMapping("/providers/{id}/suspend")
    public ResponseEntity<Map<String, Object>> suspendProvider(@PathVariable Long id, HttpServletRequest http) {
        return ResponseEntity.ok(service.suspendProvider(currentAdminId(), id, http.getRemoteAddr()));
    }

    @PostMapping("/providers/{id}/reinstate")
    public ResponseEntity<Map<String, Object>> reinstateProvider(@PathVariable Long id, HttpServletRequest http) {
        return ResponseEntity.ok(service.reinstateProvider(currentAdminId(), id, http.getRemoteAddr()));
    }

    // ===== CATEGORIES =====
    @GetMapping("/service-categories")
    public ResponseEntity<?> listCategories() {
        return ResponseEntity.ok(service.listCategories());
    }

    // ===== PROHIBITED KEYWORDS =====
    @GetMapping("/prohibited-keywords")
    public ResponseEntity<?> listKeywords() {
        return ResponseEntity.ok(service.listKeywords());
    }

    @PostMapping("/prohibited-keywords")
    public ResponseEntity<?> createKeyword(@RequestBody Map<String, String> body) {
        return ResponseEntity.ok(service.createKeyword(body.get("keyword")));
    }

    @DeleteMapping("/prohibited-keywords/{id}")
    public ResponseEntity<?> deleteKeyword(@PathVariable Long id) {
        service.deleteKeyword(id);
        return ResponseEntity.ok(Map.of("status", "deleted"));
    }

    // ===== BOOKINGS =====
    @GetMapping("/bookings")
    public ResponseEntity<PagedResponse<Map<String, Object>>> searchBookings(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Long providerUserId,
            @RequestParam(required = false) Long customerUserId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(service.searchBookings(status, providerUserId, customerUserId, page, size));
    }

    @GetMapping("/bookings/summary")
    public ResponseEntity<?> bookingSummary() {
        return ResponseEntity.ok(service.bookingSummary());
    }

    @GetMapping("/bookings/{id}")
    public ResponseEntity<?> getBooking(@PathVariable Long id) {
        return ResponseEntity.ok(service.getBooking(id));
    }

    @PostMapping("/bookings/{id}/cancel")
    public ResponseEntity<Map<String, Object>> cancelBooking(@PathVariable Long id,
                                                             @RequestBody Map<String, String> body,
                                                             HttpServletRequest http) {
        return ResponseEntity.ok(service.cancelBooking(currentAdminId(), id, body.get("reason"), http.getRemoteAddr()));
    }

    @PostMapping("/bookings/{id}/approve")
    public ResponseEntity<Map<String, Object>> approveBooking(@PathVariable Long id,
                                                              HttpServletRequest http) {
        return ResponseEntity.ok(service.approveBooking(currentAdminId(), id, http.getRemoteAddr()));
    }

    @PostMapping("/bookings/{id}/reject")
    public ResponseEntity<Map<String, Object>> rejectBooking(@PathVariable Long id,
                                                             @RequestBody Map<String, String> body,
                                                             HttpServletRequest http) {
        return ResponseEntity.ok(service.rejectBooking(currentAdminId(), id, body.get("reason"), http.getRemoteAddr()));
    }

    @PostMapping("/bookings/{id}/flag-noshow")
    public ResponseEntity<Map<String, Object>> flagNoshow(@PathVariable Long id,
                                                          @RequestBody Map<String, String> body,
                                                          HttpServletRequest http) {
        return ResponseEntity.ok(service.flagNoshow(currentAdminId(), id, body.get("reason"), http.getRemoteAddr()));
    }

    private Long currentAdminId() {
        User admin = CurrentUser.get();
        if (admin == null) throw new ApiException("Not authenticated", HttpStatus.UNAUTHORIZED);
        return admin.getId();
    }
}
