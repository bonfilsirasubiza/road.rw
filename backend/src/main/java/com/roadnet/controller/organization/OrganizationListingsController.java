package com.roadnet.controller.organization;

import com.roadnet.dto.organization.OrganizationAvailabilityResponse;
import com.roadnet.dto.organization.OrganizationListingResponse;
import com.roadnet.dto.provider.ListingRequest;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.organization.OrganizationListingsService;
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
@RequestMapping("/api/organization")
public class OrganizationListingsController {

    private final OrganizationListingsService listingsService;

    public OrganizationListingsController(OrganizationListingsService listingsService) {
        this.listingsService = listingsService;
    }

    @GetMapping("/listings")
    public List<OrganizationListingResponse> listAll(@RequestParam(required = false) Long profileId,
                                                     @RequestParam(required = false) String category,
                                                     @RequestParam(required = false) String status) {
        return listingsService.listAll(CurrentUser.get(), profileId, category, status);
    }

    @PostMapping("/managed-profiles/{id}/listings")
    public ResponseEntity<OrganizationListingResponse> createOnBehalf(@PathVariable Long id,
                                                                       @Valid @RequestBody ListingRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(listingsService.createOnBehalf(CurrentUser.get(), id, request));
    }

    @PostMapping("/managed-profiles/{profileId}/listings/{listingId}/availability")
    public ResponseEntity<com.roadnet.dto.organization.SlotOnBehalfResponse> addSlotOnBehalf(
            @PathVariable Long profileId,
            @PathVariable Long listingId,
            @Valid @RequestBody com.roadnet.dto.organization.SlotOnBehalfRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(listingsService.addSlotOnBehalf(CurrentUser.get(), profileId, listingId, request));
    }

    @GetMapping("/availability")
    public List<OrganizationAvailabilityResponse> availability(@RequestParam(required = false) Long profileId) {
        return listingsService.consolidatedAvailability(CurrentUser.get(), profileId);
    }
}