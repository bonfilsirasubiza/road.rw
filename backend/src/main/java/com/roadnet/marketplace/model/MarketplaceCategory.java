package com.roadnet.marketplace.model;

/**
 * Future Road Marketplace categories (ROAD-NET-STRATEGY-DOC §8).
 * Restaurant, hotel, adventure, concerts, spa/wellness, tours, transport, special occasions.
 */
public enum MarketplaceCategory {
    RESTAURANT("Restaurant experiences"),
    HOTEL("Hotel stays"),
    ADVENTURE("Adventure activities"),
    CONCERT("Concerts & entertainment"),
    SPA("Spa & wellness"),
    TOUR("Tours & attractions"),
    TRANSPORT("Transportation"),
    OCCASION("Special occasions");

    private final String label;

    MarketplaceCategory(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}