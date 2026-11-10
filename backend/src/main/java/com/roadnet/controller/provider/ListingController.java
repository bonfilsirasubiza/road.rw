package com.roadnet.controller.provider;

import com.roadnet.dto.provider.AvailabilityReplaceRequest;
import com.roadnet.dto.provider.AvailabilityRequest;
import com.roadnet.dto.provider.AvailabilitySlotResponse;
import com.roadnet.dto.provider.ListingRequest;
import com.roadnet.dto.provider.ListingResponse;
import com.roadnet.dto.provider.RecurringSlotRequest;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.provider.ListingService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/provider/listings")
public class ListingController {

    private final ListingService listingService;

    public ListingController(ListingService listingService) {
        this.listingService = listingService;
    }

    @PostMapping
    public ResponseEntity<ListingResponse> create(@Valid @RequestBody ListingRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(listingService.create(CurrentUser.get(), request));
    }

    @GetMapping
    public List<ListingResponse> listMine() {
        return listingService.listMine(CurrentUser.get());
    }

    @GetMapping("/{id}")
    public ListingResponse getOne(@PathVariable Long id) {
        return listingService.getOne(CurrentUser.get(), id);
    }

    @PutMapping("/{id}")
    public ListingResponse update(@PathVariable Long id, @Valid @RequestBody ListingRequest request) {
        return listingService.update(CurrentUser.get(), id, request);
    }

    @PatchMapping("/{id}/pause")
    public ListingResponse pause(@PathVariable Long id, @RequestParam boolean paused) {
        return listingService.pause(CurrentUser.get(), id, paused);
    }

    @DeleteMapping("/{id}")
    public ListingResponse archive(@PathVariable Long id) {
        return listingService.archive(CurrentUser.get(), id);
    }

    @PostMapping("/availability")
    public ResponseEntity<AvailabilitySlotResponse> addSlot(@Valid @RequestBody AvailabilityRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(listingService.addSlot(CurrentUser.get(), request));
    }

    @PutMapping("/{id}/availability")
    public List<AvailabilitySlotResponse> replaceSlots(@PathVariable Long id,
                                                       @RequestBody AvailabilityReplaceRequest request) {
        return listingService.replaceSlots(CurrentUser.get(), id, request);
    }

    @GetMapping("/{id}/availability")
    public List<AvailabilitySlotResponse> listSlots(@PathVariable Long id) {
        return listingService.listSlots(CurrentUser.get(), id);
    }

    @DeleteMapping("/availability/{slotId}")
    public void deleteSlot(@PathVariable Long slotId) {
        listingService.deleteSlot(CurrentUser.get(), slotId);
    }

    @PostMapping("/availability/recurring")
    public List<AvailabilitySlotResponse> createRecurring(
            @RequestParam Long listingId,
            @Valid @RequestBody RecurringSlotRequest request) {
        return listingService.createRecurringSlots(CurrentUser.get(), listingId, request);
    }
}