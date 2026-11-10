package com.roadnet.controller.organization;

import com.roadnet.dto.provider.BookingResponse;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.organization.OrganizationBookingsService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/organization")
public class OrganizationBookingsController {

    private final OrganizationBookingsService bookingsService;

    public OrganizationBookingsController(OrganizationBookingsService bookingsService) {
        this.bookingsService = bookingsService;
    }

    @GetMapping("/bookings")
    public List<BookingResponse> listAll(@RequestParam(required = false) Long profileId,
                                         @RequestParam(required = false) String status) {
        return bookingsService.listAll(CurrentUser.get(), profileId, status);
    }

    @PostMapping("/managed-profiles/{id}/bookings")
    public BookingResponse requestOnBehalf(@PathVariable Long id,
                                           @Valid @RequestBody com.roadnet.dto.organization.BookingOnBehalfRequest request) {
        return bookingsService.requestOnBehalf(CurrentUser.get(), id, request);
    }

    @PutMapping("/bookings/{id}/confirm")
    public BookingResponse confirm(@PathVariable Long id) {
        return bookingsService.confirm(CurrentUser.get(), id);
    }

    @PutMapping("/bookings/{id}/decline")
    public BookingResponse decline(@PathVariable Long id) {
        return bookingsService.decline(CurrentUser.get(), id);
    }

    @PutMapping("/bookings/{id}/complete")
    public BookingResponse complete(@PathVariable Long id) {
        return bookingsService.complete(CurrentUser.get(), id);
    }
}