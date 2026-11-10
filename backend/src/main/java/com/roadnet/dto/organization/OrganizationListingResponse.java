package com.roadnet.dto.organization;

import com.roadnet.dto.provider.ListingResponse;

public class OrganizationListingResponse {

    private Long profileId;
    private String profileName;
    private ListingResponse listing;

    public Long getProfileId() {
        return profileId;
    }

    public void setProfileId(Long profileId) {
        this.profileId = profileId;
    }

    public String getProfileName() {
        return profileName;
    }

    public void setProfileName(String profileName) {
        this.profileName = profileName;
    }

    public ListingResponse getListing() {
        return listing;
    }

    public void setListing(ListingResponse listing) {
        this.listing = listing;
    }
}