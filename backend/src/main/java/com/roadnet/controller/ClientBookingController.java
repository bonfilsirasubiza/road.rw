package com.roadnet.controller;

import com.roadnet.dto.provider.BookingRequest;
import com.roadnet.dto.provider.BookingResponse;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.provider.BookingService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/bookings")
public class ClientBookingController {

    private final BookingService bookingService;

    public ClientBookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @GetMapping
    public List<BookingResponse> mine(@RequestParam(required = false) String status) {
        return bookingService.listMineAsClient(CurrentUser.get(), status);
    }

    @PostMapping
    public ResponseEntity<BookingResponse> request(@Valid @RequestBody BookingRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(bookingService.requestAsClient(CurrentUser.get(), request));
    }

    @PostMapping("/{id}/cancel")
    public BookingResponse cancel(@PathVariable Long id) {
        return bookingService.cancelAsClient(CurrentUser.get(), id);
    }
}