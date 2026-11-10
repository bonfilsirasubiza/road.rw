package com.roadnet.service.provider;

import com.roadnet.dto.provider.ListingRequest;
import com.roadnet.dto.provider.ListingResponse;
import com.roadnet.model.provider.Listing;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

@Component
public class ListingMapper {

    public ListingResponse toResponse(Listing listing, long availableSlots, long blockedSlots,
                                      BigDecimal earnedRevenue) {
        ListingResponse response = new ListingResponse();
        response.setId(listing.getId());
        response.setTitle(listing.getTitle());
        response.setDescription(listing.getDescription());
        response.setCategory(listing.getCategory() == null ? null : listing.getCategory().name());
        response.setPrice(listing.getPrice());
        response.setCurrency(listing.getCurrency());
        response.setVirtual(listing.isVirtual());
        response.setTags(listing.getTags() == null ? List.of() : listing.getTags());
        response.setLocationName(listing.getLocationName());
        response.setLatitude(listing.getLatitude());
        response.setLongitude(listing.getLongitude());
        response.setDurationMinutes(listing.getDurationMinutes());
        response.setImageUrl(listing.getImageUrl());
        response.setViewCount(listing.getViewCount());
        response.setEarnedRevenue(earnedRevenue);
        response.setStatus(listing.getStatus() == null ? null : listing.getStatus().name());
        response.setPaused(listing.isPaused());
        response.setRejectionReason(listing.getRejectionReason());
        response.setCreatedAt(listing.getCreatedAt() == null ? null : listing.getCreatedAt().toString());
        response.setUpdatedAt(listing.getUpdatedAt() == null ? null : listing.getUpdatedAt().toString());
        response.setAvailableSlots(availableSlots);
        response.setBlockedSlots(blockedSlots);
        return response;
    }

    public void apply(Listing listing, ListingRequest request) {
        listing.setTitle(request.getTitle());
        listing.setDescription(request.getDescription());
        listing.setCategory(request.getCategory());
        listing.setPrice(request.getPrice());
        listing.setCurrency(request.getCurrency());
        listing.setVirtual(request.isVirtual());
        listing.setDurationMinutes(request.getDurationMinutes());
        listing.setImageUrl(request.getImageUrl());
        listing.setLocationName(request.getLocationName());
        listing.setLatitude(request.getLatitude());
        listing.setLongitude(request.getLongitude());
        listing.setRejectionReason(null);
        CollectionMutator.setCollection(listing.getTags(), request.getTags());
    }
}