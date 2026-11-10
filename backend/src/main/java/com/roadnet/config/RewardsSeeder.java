package com.roadnet.config;

import com.roadnet.model.User;
import com.roadnet.model.enums.TransactionStatus;
import com.roadnet.rewards.model.CardCategory;
import com.roadnet.rewards.model.EventCategory;
import com.roadnet.rewards.model.Mission;
import com.roadnet.rewards.model.MissionStatus;
import com.roadnet.rewards.model.MissionType;
import com.roadnet.rewards.model.PointsAction;
import com.roadnet.rewards.model.PointsTransaction;
import com.roadnet.rewards.model.RoadCard;
import com.roadnet.rewards.model.RoadEvent;
import com.roadnet.rewards.model.WalletLedgerEntry;
import com.roadnet.rewards.model.WalletLedgerKind;
import com.roadnet.rewards.repository.EventBookingRepository;
import com.roadnet.rewards.repository.MissionRepository;
import com.roadnet.rewards.repository.PointsTransactionRepository;
import com.roadnet.rewards.repository.RoadCardRepository;
import com.roadnet.rewards.repository.RoadEventRepository;
import com.roadnet.rewards.repository.WalletLedgerEntryRepository;
import com.roadnet.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Seeds the reward economy: Road Card catalogue, missions, events and a demo
 * setup for the platform owner (ROAD-NET-STRATEGY-DOC §5, §7, §8, §10).
 */
@Component
@Order(70)
@ConditionalOnProperty(name = "roadnet.seed.demo-enabled", havingValue = "true", matchIfMissing = true)
public class RewardsSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(RewardsSeeder.class);

    private final RoadCardRepository cardRepository;
    private final MissionRepository missionRepository;
    private final RoadEventRepository eventRepository;
    private final PointsTransactionRepository pointsRepository;
    private final WalletLedgerEntryRepository ledgerRepository;
    private final EventBookingRepository bookingRepository;
    private final UserRepository userRepository;

    public RewardsSeeder(RoadCardRepository cardRepository,
                         MissionRepository missionRepository,
                         RoadEventRepository eventRepository,
                         PointsTransactionRepository pointsRepository,
                         WalletLedgerEntryRepository ledgerRepository,
                         EventBookingRepository bookingRepository,
                         UserRepository userRepository) {
        this.cardRepository = cardRepository;
        this.missionRepository = missionRepository;
        this.eventRepository = eventRepository;
        this.pointsRepository = pointsRepository;
        this.ledgerRepository = ledgerRepository;
        this.bookingRepository = bookingRepository;
        this.userRepository = userRepository;
    }

    @Override
    public void run(String... args) {
        if (cardRepository.count() == 0) {
            seedCards();
        }
        if (missionRepository.count() == 0) {
            seedMissions();
        }
        if (eventRepository.count() == 0) {
            seedEvents();
        }
        ensureSignatureCard();
        ensurePremiumCards();
        ensureEventExtras();
        ensurePremiumEvents();
        if (pointsRepository.count() == 0) {
            seedDemo();
        }
        log.info("RewardsSeeder complete: {} cards, {} missions, {} events",
                cardRepository.count(), missionRepository.count(), eventRepository.count());
    }

    private void seedCards() {
        row("card-coffee", "Coffee date", CardCategory.SOCIAL, 10_000, "Café voucher for two", "Cafés & patisseries", 1);
        row("card-movie", "Movie night", CardCategory.SOCIAL, 15_000, "Cinema tickets for two", "Partner cinemas", 0);
        row("card-picnic", "Park picnic box", CardCategory.SOCIAL, 20_000, "Curated picnic at Kigali parks", "Parks & delis", 0);
        row("card-bowling", "Bowling night", CardCategory.SOCIAL, 25_000, "Bowling for two, 2 games", "Spinning & bowls clubs", 0);
        row("card-anniversary", "Anniversary dinner", CardCategory.RELATIONSHIP, 50_000, "3-course dinner for two", "Fine dining partners", 1);
        row("card-romantic", "Romantic evening", CardCategory.RELATIONSHIP, 35_000, "Candle-lit dinner & drinks", "Lounge & rooftop bars", 0);
        row("card-honeymoon", "Honeymoon getaway", CardCategory.RELATIONSHIP, 250_000, "2-night lake escape", "Partner resorts", 1);
        row("card-weekend", "Weekend get-away", CardCategory.LIFE, 150_000, "Full weekend retreat for two", "Partner lodges", 0);
        row("card-spa", "Spa & wellness day", CardCategory.LIFE, 80_000, "Spa day for two", "Partner spas", 1);
        row("card-adventure", "Adventure day", CardCategory.LIFE, 60_000, "Guided day adventure for two", "Tours & activities", 0);
        row("card-concert", "Concert & show night", CardCategory.LIFE, 45_000, "Two show tickets", "Venues & partners", 0);
        row("card-masterclass", "Wine masterclass", CardCategory.LIFE, 70_000, "Sommelier masterclass for two", "Partner restaurants", 0);
        seedTicketCards();
    }

    /**
     * The Tickets catalogue: entry to a specific, dated event rather than a
     * broad experience. Kept separate from Life experiences so a member can gift
     * "this Saturday's match" without buying a whole day out.
     */
    private void seedTicketCards() {
        row("ticket-football", "Football match seat", CardCategory.TICKETS, 20_000, "Single seat, regular-season fixture", "Stadiums & clubs", 0);
        row("ticket-concert-live", "Live concert ticket", CardCategory.TICKETS, 60_000, "One ticket to a live ROAD.rw concert", "Venues & promoters", 0);
        row("ticket-theatre", "Theatre night ticket", CardCategory.TICKETS, 35_000, "One seat, evening performance", "Theatres", 0);
        row("ticket-festival", "Festival day pass", CardCategory.TICKETS, 90_000, "Single-day festival pass", "Festivals", 0);
        row("ticket-movie-premiere", "Cinema premiere seat", CardCategory.TICKETS, 12_000, "One seat to a premiere screening", "Partner cinemas", 0);
        row("ticket-gallery", "Gallery exhibition entry", CardCategory.TICKETS, 15_000, "Exhibition entry for one", "Galleries & museums", 0);
    }

    /** Seasonal/limited collectible card (STRATEGY §7): fixed issuance creates scarcity without a gambling mechanic. */
    private void ensureSignatureCard() {
        if (cardRepository.findByCardKey("card-kigali-night").isPresent()) {
            return;
        }
        RoadCard c = new RoadCard();
        c.setCardKey("card-kigali-night");
        c.setTitle("Kigali Night — limited edition");
        c.setCategory(CardCategory.SOCIAL);
        c.setDenomination(25_000);
        c.setCurrency("RWF");
        c.setDescription("Seasonal night-out pass, limited to 25 issues.");
        c.setAppliesTo("Kigali nights & partner bars");
        c.setDurationMonths(0);
        c.setLimitedEdition(true);
        c.setTotalIssue(25);
        c.setActive(true);
        cardRepository.save(c);
    }

    /** Premium Road Cards (STRATEGY §15): Plus and above can send these collectibles. */
    private void ensurePremiumCards() {
        if (cardRepository.findByCardKey("card-skyline").isEmpty()) {
            RoadCard c = new RoadCard();
            c.setCardKey("card-skyline");
            c.setTitle("Skyline private dinner");
            c.setCategory(CardCategory.PREMIUM);
            c.setDenomination(100_000);
            c.setCurrency("RWF");
            c.setDescription("Private rooftop dinner for two — premium only.");
            c.setAppliesTo("Partner rooftop venues");
            c.setDurationMonths(0);
            c.setActive(true);
            cardRepository.save(c);
        }
        if (cardRepository.findByCardKey("card-skydive").isEmpty()) {
            RoadCard c = new RoadCard();
            c.setCardKey("card-skydive");
            c.setTitle("Skydive for two");
            c.setCategory(CardCategory.PREMIUM);
            c.setDenomination(180_000);
            c.setCurrency("RWF");
            c.setDescription("Tandem skydive experience — premium only.");
            c.setAppliesTo("Partner adventure centres");
            c.setDurationMonths(0);
            c.setActive(true);
            cardRepository.save(c);
        }
    }

    private void row(String key, String title, CardCategory category, long denomination, String description, String appliesTo, int months) {
        RoadCard c = new RoadCard();
        c.setCardKey(key);
        c.setTitle(title);
        c.setCategory(category);
        c.setDenomination(denomination);
        c.setCurrency("RWF");
        c.setDescription(description);
        c.setAppliesTo(appliesTo);
        c.setDurationMonths(months);
        c.setActive(true);
        cardRepository.save(c);
    }

    private void seedMissions() {
        mission("mission-complete-profile", "Complete your profile", "Finish your live profile to activate matches",
                20, MissionType.ONE_TIME);
        mission("mission-first-intro", "Send your first introduction", "Great connections start with a hello",
                15, MissionType.ONE_TIME);
        mission("mission-accept-connection", "Accept an invitation", "Say yes to a genuine invitation",
                10, MissionType.ONE_TIME);
        mission("mission-attend-event", "Attend a Road Event", "Show up in person and earn experience points",
                20, MissionType.ONE_TIME);
        mission("mission-send-card", "Send your first Road Card", "A thoughtful gesture builds a real impression",
                15, MissionType.ONE_TIME);
        mission("mission-wallet-topup", "Fund your Road Wallet", "Top up ready for a memorable gesture",
                10, MissionType.ONE_TIME);
        mission("mission-daily-interaction", "Daily connection", "Send one meaningful introduction today",
                5, MissionType.DAILY);
        mission("mission-verify-identity", "Verify your identity", "Complete identity verification for trust level",
                30, MissionType.ONE_TIME);
    }

    private void mission(String key, String title, String description, int points, MissionType type) {
        Mission m = new Mission();
        m.setMissionKey(key);
        m.setTitle(title);
        m.setDescription(description);
        m.setPoints(points);
        m.setType(type);
        m.setStatus(MissionStatus.ACTIVE);
        missionRepository.save(m);
    }

    private void seedEvents() {
        event("City mixer · Kigali", EventCategory.NETWORKING, "Kigali", "Rooftop 7 Garden",
                "KG 7 Ave", "An evening mixer for new and returning members.", 120, plusDays7(3));
        event("Lake Kivu weekend", EventCategory.ADVENTURE, "Rubavu", "Lake Shore Resort", "Rubavu waterfront",
                "A curated weekend escape to the lakeside.", 40, plusDays7(12));
        event("Wine & dine evening", EventCategory.FOOD, "Kigali", "La Patisserie", "KK 15 Rd",
                "A sommelier-guided tasting paired with dinner.", 30, plusDays7(5));
        event("Live jazz night", EventCategory.MUSIC, "Kigali", "Inema Arts Centre", "KN 4 Ave",
                "Live jazz with an intimate audience.", 80, plusDays7(7));
        event("Mount Gahinga hike", EventCategory.ADVENTURE, "Musanze", "Base camp", "Gahinga trailhead",
                "A guided sunrise hike for active members.", 25, plusDays7(10));
        event("Wellness Sunday", EventCategory.WELLNESS, "Kigali", "Azure Wellness", "KG 9 Ave",
                "Yoga, brunch and grounding workshop.", 50, plusDays7(8));
    }

    private void event(String title, EventCategory category, String city, String venue, String address,
                       String description, int capacity, LocalDateTime starts) {
        RoadEvent e = new RoadEvent();
        e.setTitle(title);
        e.setCategory(category);
        e.setCity(city);
        e.setVenue(venue);
        e.setAddress(address);
        e.setDescription(description);
        e.setHostName("ROAD.rw crew");
        e.setPrice(0);
        e.setCapacity(capacity);
        e.setStartsAt(starts);
        e.setEndsAt(starts.plusHours(3));
        e.setPointsAward(20);
        e.setQrSecret(com.roadnet.rewards.service.EventService.freshSecret());
        e.setActive(true);
        eventRepository.save(e);
    }

    /** Paid-ticket prices + verified challenges (STRATEGY §8, §9) applied on every boot so existing dev DBs converge. */
    private void ensureEventExtras() {
        applyExtra("City mixer · Kigali", 0, 30000, "Connect with 3 verified members");
        applyExtra("Wine & dine evening", 25_000, 30000, "Share a tasting pair with a guest");
        applyExtra("Live jazz night", 20_000, 30000, "Join the after-show artist photo circle");
        applyExtra("Wellness Sunday", 10_000, 30000, "Complete the full 60-min yoga flow");
    }

    private void applyExtra(String title, double price, int pointsAward, String challenge) {
        eventRepository.findByTitle(title).ifPresent(e -> {
            e.setPrice(price);
            e.setPointsAward(pointsAward);
            e.setChallenge(challenge);
            eventRepository.save(e);
        });
    }

    /** Subscription + status-gated events (STRATEGY §15 Premium events; §5 milestones 1,000/2,500). */
    private void ensurePremiumEvents() {
        if (eventRepository.findByTitle("Skyline Soirée · Nairobi").isEmpty()) {
            gatedEvent("Skyline Soirée · Nairobi", EventCategory.MUSIC, "Nairobi", "Giraffe Centre terrace",
                    "A premium rooftop soirée for Gold & Platinum members (Plus needs Connector status).",
                    35_000, 60, plusDays7(6), true, false, false);
        }
        if (eventRepository.findByTitle("Adventurer's Volcano Run").isEmpty()) {
            gatedEvent("Adventurer's Volcano Run", EventCategory.ADVENTURE, "Musanze",
                    "Bisoke trailhead", "An exclusive climb — unlocks at 1,000 Road Points (Adventurer).",
                    25_000, 30, plusDays7(14), false, true, false);
        }
        if (eventRepository.findByTitle("Road VIP Gala").isEmpty()) {
            gatedEvent("Road VIP Gala", EventCategory.NETWORKING, "Kigali", "Kigali Convention Centre",
                    "The highest-status night in Road.rw — unlocks at 2,500 Road Points (Influencer).",
                    80_000, 50, plusDays7(20), true, true, true);
        }
    }

    private void gatedEvent(String title, EventCategory category, String city, String venue, String description,
                            double price, int capacity, LocalDateTime starts,
                            boolean premium, boolean exclusive, boolean vip) {
        RoadEvent e = new RoadEvent();
        e.setTitle(title);
        e.setCategory(category);
        e.setCity(city);
        e.setVenue(venue);
        e.setAddress(venue);
        e.setDescription(description);
        e.setHostName("ROAD.rw experiences");
        e.setPrice(price);
        e.setCapacity(capacity);
        e.setStartsAt(starts);
        e.setEndsAt(starts.plusHours(4));
        e.setPointsAward(30);
        e.setQrSecret(com.roadnet.rewards.service.EventService.freshSecret());
        e.setActive(true);
        e.setPremium(premium);
        e.setExclusive(exclusive);
        e.setVip(vip);
        eventRepository.save(e);
    }

    private LocalDateTime plusDays7(int hour) {
        return LocalDateTime.now().plusDays(7).withHour(hour).withMinute(0).withSecond(0).withNano(0);
    }

    private void seedDemo() {
        User owner = byEmail("amara.diallo@example.com");
        if (owner == null) {
            log.warn("RewardsSeeder: owner demo user not found, skipping demo setup");
            return;
        }
        // starter Road Points from the onboarding journey
        grant(owner, PointsAction.PROFILE_COMPLETE, 10, "Onboarding: profile completed", "PROFILE", null);
        grant(owner, PointsAction.PHONE_VERIFIED, 10, "Onboarding: phone verified", "PHONE", null);

        // starter wallet for a first gesture
        owner.setWalletBalance(owner.getWalletBalance() + 100_000);
        userRepository.save(owner);
        WalletLedgerEntry credit = new WalletLedgerEntry(owner, 100_000, owner.getWalletBalance(),
                WalletLedgerKind.TOP_UP, "Welcome wallet top-up (demo)");
        credit.setStatus(TransactionStatus.COMPLETED);
        ledgerRepository.save(credit);

        // showcase referral code for the owner
        owner.setReferralCode("ROADAMARA");
        userRepository.save(owner);

        List<User> seeders = userRepository.findByReferredById(null);
        seeders.stream().filter(u -> u.getReferralCode() == null).limit(3).forEach(u -> {
            u.setReferralCode("ROAD" + (u.getId() + 7001));
            userRepository.save(u);
        });
        log.info("RewardsSeeder: demo setup complete for {}", owner.getEmail());
    }

    private void grant(User u, PointsAction action, int value, String reason, String refType, Long refId) {
        PointsTransaction t = new PointsTransaction(u, action, value, reason, refType, refId);
        t.setStatus(TransactionStatus.COMPLETED);
        pointsRepository.save(t);
        u.setPointsBalance(u.getPointsBalance() + value);
        userRepository.save(u);
    }

    private User byEmail(String email) {
        return userRepository.findByEmail(email).orElse(null);
    }
}