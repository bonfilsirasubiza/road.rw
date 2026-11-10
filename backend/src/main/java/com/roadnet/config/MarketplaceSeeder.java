package com.roadnet.config;

import com.roadnet.marketplace.model.Experience;
import com.roadnet.marketplace.model.MarketplaceCategory;
import com.roadnet.marketplace.repository.ExperienceRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * Seeds the Road Marketplace (ROAD-NET-STRATEGY-DOC A8) across categories and
 * priority cities - restaurant, hotel, adventure, concert, spa, tour, transport, occasions.
 */
@Component
@Order(72)
@ConditionalOnProperty(name = "roadnet.seed.demo-enabled", havingValue = "true", matchIfMissing = true)
public class MarketplaceSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(MarketplaceSeeder.class);

    private final ExperienceRepository experienceRepository;

    public MarketplaceSeeder(ExperienceRepository experienceRepository) {
        this.experienceRepository = experienceRepository;
    }

    @Override
    public void run(String... args) {
        if (experienceRepository.count() > 0) {
            return;
        }
        exp("CR7 lounge tasting", MarketplaceCategory.RESTAURANT, "Kigali", "KG 7 bar & grill",
                25_000, 40);
        exp("Lakeside dinner at Lake Kivu", MarketplaceCategory.RESTAURANT, "Rubavu", "Lake Shore Resort",
                60_000, 20);
        exp("Huye coffee house experience", MarketplaceCategory.RESTAURANT, "Huye", "University roundabout",
                12_000, 30);
        exp("Kigali boutique hotel night", MarketplaceCategory.HOTEL, "Kigali", "Hotel des Mille Collines",
                120_000, 10);
        exp("Musanze eco-lodge escape", MarketplaceCategory.HOTEL, "Musanze", "Gorilla lodge area",
                95_000, 8);
        exp("Sunrise at Diana's peak", MarketplaceCategory.ADVENTURE, "Musanze", "Gahinga trailhead",
                45_000, 15);
        exp("Kayak tour on Lake Kivu", MarketplaceCategory.ADVENTURE, "Rubavu", "Rubavu waterfront",
                30_000, 12);
        exp("Acoustic night at Inema", MarketplaceCategory.CONCERT, "Kigali", "Inema Arts Centre",
                20_000, 80);
        exp("Jazz brunch in Nairobi", MarketplaceCategory.CONCERT, "Nairobi", "River side lounge",
                20_000, 60);
        exp("Spa & wellness day", MarketplaceCategory.SPA, "Kigali", "Azure Wellness",
                40_000, 20);
        exp("Kampala city walking tour", MarketplaceCategory.TOUR, "Kampala", "Old town start point",
                15_000, 25);
        exp("Island boat tour", MarketplaceCategory.TOUR, "Kigali", "Lake Muhazi jetty",
                28_000, 20);
        exp("Ride-hail pass", MarketplaceCategory.TRANSPORT, "Kigali", "City-wide drivers",
                10_000, 100);
        exp("Dar es Salaam beach transfer", MarketplaceCategory.TRANSPORT, "Dar es Salaam", "CBD pickup",
                18_000, 50);
        exp("Birthday surprise box", MarketplaceCategory.OCCASION, "Kigali", "Delivery city-wide",
                25_000, 30);
        exp("New in town welcome kit", MarketplaceCategory.OCCASION, "Nairobi", "Various partners",
                15_000, 40);
        log.info("MarketplaceSeeder: {} experiences", experienceRepository.count());
    }

    private void exp(String title, MarketplaceCategory category, String city, String address,
                     long priceRwf, int capacity) {
        Experience e = new Experience();
        e.setProviderUserId(0L);
        e.setTitle(title);
        e.setCategory(category);
        e.setCity(city);
        e.setAddress(address);
        e.setDescription(title + " — redeemable with your Road Wallet towards a real-world experience.");
        e.setPriceRwf(priceRwf);
        e.setCapacity(capacity);
        e.setActive(true);
        experienceRepository.save(e);
    }
}