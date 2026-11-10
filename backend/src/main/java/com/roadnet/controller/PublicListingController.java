package com.roadnet.controller;

import com.roadnet.model.provider.AvailabilitySlot;
import com.roadnet.model.provider.Listing;
import com.roadnet.model.provider.ListingStatus;
import com.roadnet.model.provider.ProviderProfile;
import com.roadnet.repository.provider.AvailabilitySlotRepository;
import com.roadnet.repository.provider.ListingRepository;
import com.roadnet.repository.provider.ProviderProfileRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/listings")
public class PublicListingController {

    private final ListingRepository listingRepository;
    private final AvailabilitySlotRepository slotRepository;
    private final ProviderProfileRepository profileRepository;

    public PublicListingController(ListingRepository listingRepository,
                                   AvailabilitySlotRepository slotRepository,
                                   ProviderProfileRepository profileRepository) {
        this.listingRepository = listingRepository;
        this.slotRepository = slotRepository;
        this.profileRepository = profileRepository;
    }

    @GetMapping
    public List<Map<String, Object>> catalog() {
        List<Map<String, Object>> out = new ArrayList<>();
        for (Listing l : listingRepository.findAll()) {
            if (l.getStatus() == ListingStatus.LIVE && !l.isPaused()) {
                out.add(render(l));
            }
        }
        return out;
    }

    @GetMapping("/{id}")
    public Map<String, Object> detail(@PathVariable Long id) {
        Optional<Listing> maybe = listingRepository.findById(id);
        if (maybe.isEmpty()) {
            return Map.of("error", "Listing not found");
        }
        Listing listing = maybe.get();
        if (listing.getStatus() != ListingStatus.LIVE || listing.isPaused()) {
            return Map.of("error", "listing not bookable");
        }
        return render(listing);
    }

    private Map<String, Object> render(Listing l) {
        Map<String, Object> m = new HashMap<>();
        m.put("id", l.getId());
        m.put("title", l.getTitle());
        m.put("description", l.getDescription());
        m.put("category", l.getCategory() == null ? null : l.getCategory().name());
        m.put("price", l.getPrice() == null ? null : l.getPrice().setScale(2));
        m.put("currency", l.getCurrency());
        m.put("virtual", l.isVirtual());
        m.put("locationName", l.getLocationName());
        m.put("tags", l.getTags() == null ? List.of() : l.getTags());
        ProfileProviderSlim provider = new ProfileProviderSlim();
        profileRepository.findByUserId(l.getProviderUserId()).ifPresent(p -> {
            provider.businessName = p.getBusinessName();
            provider.city = p.getCity();
        });
        m.put("provider", provider.toMap());
        List<Map<String, Object>> slots = new ArrayList<>();
        for (AvailabilitySlot s : slotRepository.findByListingIdOrderByStartTimeAsc(l.getId())) {
            Map<String, Object> sm = new HashMap<>();
            sm.put("id", s.getId());
            sm.put("startTime", s.getStartTime() == null ? null : s.getStartTime().toString());
            sm.put("durationMinutes", s.getDurationMinutes());
            sm.put("locked", s.isLocked());
            slots.add(sm);
        }
        m.put("slots", slots);
        return m;
    }

    private static class ProfileProviderSlim {
        String businessName;
        String city;

        Map<String, Object> toMap() {
            Map<String, Object> m = new HashMap<>();
            m.put("businessName", businessName);
            m.put("city", city);
            return m;
        }
    }
}