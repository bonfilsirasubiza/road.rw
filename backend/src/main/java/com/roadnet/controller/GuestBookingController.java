package com.roadnet.controller;

import com.roadnet.dto.GuestBookingRequest;
import com.roadnet.service.GuestBookingService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Public, unauthenticated guest checkout for the landing page. Creates a
 * PENDING_ADMIN_REVIEW booking (no account required); an admin approves or
 * rejects it. Rate limited per email address.
 */
@RestController
@RequestMapping("/api/public/guest-bookings")
public class GuestBookingController {

    private final GuestBookingService guestBookingService;

    public GuestBookingController(GuestBookingService guestBookingService) {
        this.guestBookingService = guestBookingService;
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> request(@Valid @RequestBody GuestBookingRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(guestBookingService.request(request));
    }
}