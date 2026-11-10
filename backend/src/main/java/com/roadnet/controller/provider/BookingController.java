package com.roadnet.controller.provider;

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
@RequestMapping("/api/provider/bookings")
public class BookingController {

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @GetMapping
    public List<BookingResponse> list(@RequestParam(required = false) String status) {
        return bookingService.listMine(CurrentUser.get(), status);
    }

    @GetMapping("/{id}")
    public BookingResponse getOne(@PathVariable Long id) {
        return bookingService.getOne(CurrentUser.get(), id);
    }

    @PostMapping("/{id}/confirm")
    public BookingResponse confirm(@PathVariable Long id) {
        return bookingService.confirm(CurrentUser.get(), id);
    }

    @PostMapping("/{id}/decline")
    public BookingResponse decline(@PathVariable Long id) {
        return bookingService.decline(CurrentUser.get(), id);
    }

    @PostMapping("/{id}/complete")
    public BookingResponse complete(@PathVariable Long id) {
        return bookingService.complete(CurrentUser.get(), id);
    }

    /**
     * TEMP client-simulation stub — replaced by the client track's own booking
     * creation endpoints. See BookingService.simulateClientRequest.
     */
    @PostMapping("/simulate")
    public ResponseEntity<BookingResponse> simulate(@Valid @RequestBody BookingRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(bookingService.simulateClientRequest(CurrentUser.get(), request));
    }
}